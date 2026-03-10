import { z } from "zod";

export const listNotesSchema = z.object({
  query: z.object({
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(100).default(20),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    noteNumber: z.string().optional(),
  }),
});

export const noteParamsSchema = z.object({
  params: z.object({
    id: z.string().uuid("ID inválido"),
  }),
});
