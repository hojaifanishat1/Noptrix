import type { RequestHandler } from "express";
import { Types } from "mongoose";
import { asyncHandler } from "../../utils/asyncHandler";
import { getAuthenticatedRiderId } from "../../middlewares/riderAuth.middleware";
import { Ticket } from "../tickets/ticket.model";
import { TicketMessage } from "../tickets/ticket-message.model";
import {
  TICKET_AUTHOR_TYPES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from "../tickets/ticket.types";
import { RiderSupportTicketModel } from "./rider-support-ticket.model";
import {
  createRiderSupportTicketSchema,
  riderSupportReplySchema,
} from "./rider-support.validator";

const getTicketId = (req: Parameters<RequestHandler>[0]): string => {
  const value = req.params.ticketId;
  return Array.isArray(value) ? value[0] : value;
};

const getRiderObjectId = (riderId: string) =>
  new Types.ObjectId(riderId);

async function getTicketWithMessages(ticket: { _id: Types.ObjectId }) {
  const messages = await TicketMessage.find({
    ticketId: ticket._id,
    isInternalNote: false,
  })
    .sort({ createdAt: 1 })
    .lean();

  return { ...ticket, messages };
}

// Import old RiderSupportTicket records into the central inbox.
// Original records are kept unchanged.
async function syncLegacyRiderTickets(riderId: string) {
  const riderObjectId = getRiderObjectId(riderId);

  const legacyTickets = await RiderSupportTicketModel.find({
    riderId: riderObjectId,
  })
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  for (const legacy of legacyTickets) {
    const existing = await Ticket.findOne({
      legacyTicketId: legacy._id,
      sourceType: "RIDER",
      sourceId: riderObjectId,
    });

    if (existing) continue;

    const createdAt = legacy.createdAt ?? new Date();

    const centralTicket = await Ticket.create({
      ticketNumber: legacy.ticketNumber,
      sourceType: "RIDER",
      sourceId: riderObjectId,
      legacyTicketId: legacy._id,
      subject: legacy.subject,
      description: legacy.description,
      category: legacy.category.toLowerCase(),
      status: legacy.status,
      priority: TICKET_PRIORITIES.MEDIUM,
      lastMessageAt: legacy.updatedAt ?? createdAt,
    });

    await TicketMessage.create({
      ticketId: centralTicket._id,
      authorId: riderObjectId,
      authorType: TICKET_AUTHOR_TYPES.RIDER,
      message: legacy.description,
      isInternalNote: false,
      createdAt,
    });

    for (const oldMessage of legacy.messages ?? []) {
      await TicketMessage.create({
        ticketId: centralTicket._id,
        authorId: riderObjectId,
        authorType: TICKET_AUTHOR_TYPES.RIDER,
        message: oldMessage.message,
        isInternalNote: false,
        createdAt: oldMessage.createdAt ?? createdAt,
      });
    }
  }
}

export const listMyRiderSupportTickets: RequestHandler = asyncHandler(
  async (req, res) => {
    const riderId = getAuthenticatedRiderId(req);
    const sourceId = getRiderObjectId(riderId);

    await syncLegacyRiderTickets(riderId);

    const tickets = await Ticket.find({
      sourceType: "RIDER",
      sourceId,
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const data = await Promise.all(
      tickets.map((ticket) => getTicketWithMessages(ticket)),
    );

    res.status(200).json({
      success: true,
      message: "Support tickets retrieved.",
      data,
    });
  },
);

export const createMyRiderSupportTicket: RequestHandler = asyncHandler(
  async (req, res) => {
    const riderId = getAuthenticatedRiderId(req);
    const sourceId = getRiderObjectId(riderId);
    const input = createRiderSupportTicketSchema.parse(req.body);
    const now = new Date();

    const ticket = await Ticket.create({
      ticketNumber: `RDR-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
      sourceType: "RIDER",
      sourceId,
      subject: input.subject,
      description: input.description,
      category: input.category.toLowerCase(),
      status: TICKET_STATUSES.OPEN,
      priority: TICKET_PRIORITIES.MEDIUM,
      lastMessageAt: now,
    });

    await TicketMessage.create({
      ticketId: ticket._id,
      authorId: sourceId,
      authorType: TICKET_AUTHOR_TYPES.RIDER,
      message: input.description,
      isInternalNote: false,
    });

    const data = await getTicketWithMessages(ticket.toObject());

    res.status(201).json({
      success: true,
      message: "Support ticket created.",
      data,
    });
  },
);

export const getMyRiderSupportTicket: RequestHandler = asyncHandler(
  async (req, res) => {
    const riderId = getAuthenticatedRiderId(req);
    const ticketId = getTicketId(req);

    if (!Types.ObjectId.isValid(ticketId)) {
      res.status(404).json({ success: false, message: "Ticket not found." });
      return;
    }

    await syncLegacyRiderTickets(riderId);

    const ticket = await Ticket.findOne({
      sourceType: "RIDER",
      sourceId: getRiderObjectId(riderId),
      $or: [
        { _id: new Types.ObjectId(ticketId) },
        { legacyTicketId: new Types.ObjectId(ticketId) },
      ],
    }).lean();

    if (!ticket) {
      res.status(404).json({ success: false, message: "Ticket not found." });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Support ticket retrieved.",
      data: await getTicketWithMessages(ticket),
    });
  },
);

export const replyToMyRiderSupportTicket: RequestHandler = asyncHandler(
  async (req, res) => {
    const riderId = getAuthenticatedRiderId(req);
    const ticketId = getTicketId(req);
    const input = riderSupportReplySchema.parse(req.body);

    if (!Types.ObjectId.isValid(ticketId)) {
      res.status(404).json({ success: false, message: "Ticket not found." });
      return;
    }

    await syncLegacyRiderTickets(riderId);

    const ticket = await Ticket.findOne({
      sourceType: "RIDER",
      sourceId: getRiderObjectId(riderId),
      $or: [
        { _id: new Types.ObjectId(ticketId) },
        { legacyTicketId: new Types.ObjectId(ticketId) },
      ],
    });

    if (!ticket) {
      res.status(404).json({ success: false, message: "Ticket not found." });
      return;
    }

    if (
      ticket.status === TICKET_STATUSES.CLOSED
    ) {
      res.status(400).json({
        success: false,
        message: "This ticket is closed.",
      });
      return;
    }

    await TicketMessage.create({
      ticketId: ticket._id,
      authorId: getRiderObjectId(riderId),
      authorType: TICKET_AUTHOR_TYPES.RIDER,
      message: input.message,
      isInternalNote: false,
    });

    ticket.lastMessageAt = new Date();
    ticket.status = TICKET_STATUSES.OPEN;
    await ticket.save();

    res.status(200).json({
      success: true,
      message: "Reply added.",
      data: await getTicketWithMessages(ticket.toObject()),
    });
  },
);

export const closeMyRiderSupportTicket: RequestHandler = asyncHandler(
  async (req, res) => {
    const riderId = getAuthenticatedRiderId(req);
    const ticketId = getTicketId(req);

    if (!Types.ObjectId.isValid(ticketId)) {
      res.status(404).json({ success: false, message: "Ticket not found." });
      return;
    }

    await syncLegacyRiderTickets(riderId);

    const ticket = await Ticket.findOne({
      sourceType: "RIDER",
      sourceId: getRiderObjectId(riderId),
      $or: [
        { _id: new Types.ObjectId(ticketId) },
        { legacyTicketId: new Types.ObjectId(ticketId) },
      ],
    });

    if (!ticket) {
      res.status(404).json({ success: false, message: "Ticket not found." });
      return;
    }

    ticket.status = TICKET_STATUSES.CLOSED;
    ticket.closedAt = new Date();
    await ticket.save();

    res.status(200).json({
      success: true,
      message: "Support ticket closed.",
      data: await getTicketWithMessages(ticket.toObject()),
    });
  },
);
