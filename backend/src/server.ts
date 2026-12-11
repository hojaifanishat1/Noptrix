import { startAutomationScheduleWorker, stopAutomationScheduleWorker } from "./jobs/automation-schedule.worker";
import http from "http";

import app from "./app";
import {
  initializeLiveChatSocket,
  disconnectLiveChatSockets,
} from "./modules/live-chat/live-chat.socket";
import {
  disconnectNotificationSockets,
  initializeNotificationSocket,
} from "./modules/notifications/notification.socket";
import { initializeTrackingSocket } from "./modules/tracking/tracking.socket";

import { env } from "./config/env";
import { startExportWorker, stopExportWorker } from "./modules/export-jobs/export-job.worker";
import { closeExportQueue } from "./modules/export-jobs/export-job.queue";
import {
  startExportExpiryWorker,
  stopExportExpiryWorker,
} from "./modules/export-jobs/export-expiry.worker";

import { connectDatabase, disconnectDatabase } from "./config/database";

import { connectRedis, disconnectRedis } from "./config/redis";
import { configurePayment } from "./config/payment";

import {
  configureCloudinary,
  verifyCloudinaryConnection,
  isCloudinaryConfiguredStatus,
} from "./config/cloudinary";

import {
  configureMail,
  verifyMailConnection,
  isMailConfiguredStatus,
  closeMailTransporter,
} from "./config/mail";

import { logger } from "./utils/logger";

import {
  startAnnouncementWorker,
  stopAnnouncementWorker,
} from "./jobs/announcement.worker";

import {
  startNotificationWorker,
  stopNotificationWorker,
} from "./jobs/notification.worker";

import {
  startProductPublishWorker,
  stopProductPublishWorker,
} from "./jobs/product-publish.worker";

/*
|--------------------------------------------------------------------------
| HTTP Server
|--------------------------------------------------------------------------
*/

const server = http.createServer(app);

initializeLiveChatSocket(server);
initializeNotificationSocket();
initializeTrackingSocket();

/*
|--------------------------------------------------------------------------
| Server State
|--------------------------------------------------------------------------
*/

let isShuttingDown = false;

/*
|--------------------------------------------------------------------------
| Graceful Shutdown
|--------------------------------------------------------------------------
*/

const gracefulShutdown = async (signal: string): Promise<void> => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  disconnectLiveChatSockets();
  disconnectNotificationSockets();

  logger.info(
    {
      signal,
    },
    "Shutdown signal received. Starting graceful shutdown...",
  );

  /*
    |--------------------------------------------------------------------------
    | Stop Accepting New Connections
    |--------------------------------------------------------------------------
    */

  server.close(async (serverError) => {
    if (serverError) {
      logger.error(
        {
          error: serverError,
        },
        "HTTP server failed to close cleanly.",
      );
    } else {
      logger.info("HTTP server closed.");
    }

    /*
            |--------------------------------------------------------------------------
            | Stop Notification Worker
            |--------------------------------------------------------------------------
            */

    try {
      await stopNotificationWorker();
      logger.info("Notification worker stopped.");
    } catch (error) {
      logger.error(
        { error },
        "Notification worker shutdown failed.",
      );
    }

    try {
      await stopAutomationScheduleWorker();
      logger.info("Automation schedule worker stopped.");
    } catch (error) {
      logger.error(
        { error },
        "Automation schedule worker shutdown failed.",
      );
    }

    /*
            |--------------------------------------------------------------------------
            | Stop Announcement Worker
            |--------------------------------------------------------------------------
            */

    try {
      await stopAnnouncementWorker();

      logger.info("Announcement worker stopped.");
    } catch (error) {
      logger.error(
        {
          error,
        },
        "Announcement worker shutdown failed.",
      );
    }

    try {
      await stopProductPublishWorker();
      logger.info("Product publish worker stopped.");
    } catch (error) {
      logger.error(
        { error },
        "Product publish worker shutdown failed.",
      );
    }

    /*
            |--------------------------------------------------------------------------
            | Close Mail Transporter
            |--------------------------------------------------------------------------
            */

    try {
      closeMailTransporter();

      logger.info("Mail transporter closed.");
    } catch (error) {
      logger.error(
        {
          error,
        },
        "Mail transporter shutdown failed.",
      );
    }

    try {
      await stopExportExpiryWorker();
      await stopExportWorker();
      await closeExportQueue();
      logger.info("Export worker and queue stopped.");
    } catch (error) {
      logger.error({ error }, "Export worker shutdown failed.");
    }

    /*
            |--------------------------------------------------------------------------
            | Disconnect Redis
            |--------------------------------------------------------------------------
            */

    try {
      await disconnectRedis();

      logger.info("Redis disconnected.");
    } catch (error) {
      logger.error(
        {
          error,
        },
        "Redis shutdown failed.",
      );
    }

    /*
            |--------------------------------------------------------------------------
            | Disconnect Database
            |--------------------------------------------------------------------------
            */

    try {
      await disconnectDatabase();

      logger.info("Database disconnected.");
    } catch (error) {
      logger.error(
        {
          error,
        },
        "Database shutdown failed.",
      );
    }

    /*
            |--------------------------------------------------------------------------
            | Shutdown Complete
            |--------------------------------------------------------------------------
            */

    logger.info("NOPTRIX server shutdown completed successfully.");

    process.exit(serverError ? 1 : 0);
  });
};

/*
|--------------------------------------------------------------------------
| Application Bootstrap
|--------------------------------------------------------------------------
*/

const bootstrap = async (): Promise<void> => {
  try {
    logger.info("Starting NOPTRIX backend...");

    /*
    |--------------------------------------------------------------------------
    | Start HTTP Server Immediately
    |--------------------------------------------------------------------------
    |
    | Liveness remains available while dependencies initialize.
    | Readiness checks MongoDB and Redis separately.
    |--------------------------------------------------------------------------
    */

    server.listen(env.PORT, "0.0.0.0", () => {
      logger.info(
        {
          port: env.PORT,
          environment: env.NODE_ENV,
        },
        `NOPTRIX API is listening on port ${env.PORT}.`,
      );
    });


    /*
        |--------------------------------------------------------------------------
        | Database
        |--------------------------------------------------------------------------
        */

    await connectDatabase();

    logger.info("Database connection established.");

    /*
        |--------------------------------------------------------------------------
        | Redis
        |--------------------------------------------------------------------------
        */

    await connectRedis();

    logger.info("Redis connection established.");

    configurePayment();

    /*
        |--------------------------------------------------------------------------
        | Announcement Worker
        |--------------------------------------------------------------------------
        */

    if (env.ENABLE_BACKGROUND_WORKERS) {
      startAnnouncementWorker();
      await startProductPublishWorker();

      logger.info("Announcement worker started.");

      /*
          |--------------------------------------------------------------------------
          | Notification Worker
          |--------------------------------------------------------------------------
          */

      startNotificationWorker();
      await startAutomationScheduleWorker();

      logger.info("Notification worker started.");
    } else {
      logger.warn("Background workers are disabled for this instance.");
    }

    /*
        |--------------------------------------------------------------------------
        | Cloudinary
        |--------------------------------------------------------------------------
        */

    configureCloudinary();

    if (isCloudinaryConfiguredStatus()) {
      const cloudinaryVerified = await verifyCloudinaryConnection();

      if (!cloudinaryVerified) {
        throw new Error("Cloudinary connection verification failed.");
      }

      logger.info("Cloudinary connection established.");
    }

    if (env.ENABLE_BACKGROUND_WORKERS) {
      startExportWorker();
      await startExportExpiryWorker();
      logger.info("Export worker and expiry cleanup worker started.");
    }

    /*
        |--------------------------------------------------------------------------
        | Email / SMTP
        |--------------------------------------------------------------------------
        */

    configureMail();

    if (isMailConfiguredStatus()) {
      const mailVerified = await verifyMailConnection();

      if (mailVerified) {
        logger.info("SMTP mail connection established.");
      } else {
        logger.warn(
          "SMTP is unavailable. API startup will continue; email delivery may fail until SMTP connectivity is restored.",
        );
      }
    } else {
      logger.warn(
        "SMTP mail is not configured. Email delivery remains unavailable.",
      );
    }

  } catch (error) {
    logger.error(
      {
        error,
      },
      "NOPTRIX backend failed to start.",
    );

    /*
    |--------------------------------------------------------------------------
    | HTTP Server Cleanup
    |--------------------------------------------------------------------------
    */

    if (server.listening) {
      await new Promise<void>((resolve) => {
        server.close((serverError) => {
          if (serverError) {
            logger.error(
              { error: serverError },
              "HTTP server cleanup failed after startup error.",
            );
          } else {
            logger.info("HTTP server closed after startup error.");
          }

          resolve();
        });
      });
    }

    /*
        |--------------------------------------------------------------------------
        | Automation Schedule Worker Cleanup
        |--------------------------------------------------------------------------
        */

    try {
      await stopAutomationScheduleWorker();
      logger.info("Automation schedule worker cleanup completed.");
    } catch (shutdownError) {
      logger.error(
        { error: shutdownError },
        "Automation schedule worker cleanup failed after startup error.",
      );
    }

    /*
        |--------------------------------------------------------------------------
        | Notification Worker Cleanup
        |--------------------------------------------------------------------------
        */

    try {
      await stopNotificationWorker();

      logger.info("Notification worker cleanup completed.");
    } catch (shutdownError) {
      logger.error(
        {
          error: shutdownError,
        },
        "Notification worker cleanup failed after startup error.",
      );
    }

    /*
        |--------------------------------------------------------------------------
        | Announcement Worker Cleanup
        |--------------------------------------------------------------------------
        */

    try {
      await stopAnnouncementWorker();

      logger.info("Announcement worker cleanup completed.");
    } catch (shutdownError) {
      logger.error(
        {
          error: shutdownError,
        },
        "Announcement worker cleanup failed after startup error.",
      );
    }

    try {
      await stopProductPublishWorker();
      logger.info("Product publish worker cleanup completed.");
    } catch (shutdownError) {
      logger.error(
        { error: shutdownError },
        "Product publish worker cleanup failed after startup error.",
      );
    }

    try {
      await stopExportExpiryWorker();
      await stopExportWorker();
      await closeExportQueue();
    } catch (shutdownError) {
      logger.error({ error: shutdownError }, "Export worker cleanup failed.");
    }

    /*
        |--------------------------------------------------------------------------
        | Redis Cleanup
        |--------------------------------------------------------------------------
        */

    try {
      await disconnectRedis();
    } catch (shutdownError) {
      logger.error(
        {
          error: shutdownError,
        },
        "Redis cleanup failed after startup error.",
      );
    }

    /*
        |--------------------------------------------------------------------------
        | Database Cleanup
        |--------------------------------------------------------------------------
        */

    try {
      await disconnectDatabase();
    } catch (shutdownError) {
      logger.error(
        {
          error: shutdownError,
        },
        "Database cleanup failed after startup error.",
      );
    }

    process.exit(1);
  }
};

/*
|--------------------------------------------------------------------------
| Process Signals
|--------------------------------------------------------------------------
*/

process.on("SIGTERM", () => {
  void gracefulShutdown("SIGTERM");
});

process.on("SIGINT", () => {
  void gracefulShutdown("SIGINT");
});

/*
|--------------------------------------------------------------------------
| Uncaught Exception
|--------------------------------------------------------------------------
*/

process.on("uncaughtException", (error) => {
  logger.error(
    {
      error,
    },
    "Uncaught exception detected.",
  );

  void gracefulShutdown("uncaughtException");
});

/*
|--------------------------------------------------------------------------
| Unhandled Promise Rejection
|--------------------------------------------------------------------------
*/

process.on("unhandledRejection", (reason) => {
  logger.error(
    {
      reason,
    },
    "Unhandled promise rejection detected.",
  );

  void gracefulShutdown("unhandledRejection");
});

/*
|--------------------------------------------------------------------------
| Start Application
|--------------------------------------------------------------------------
*/

void bootstrap();
