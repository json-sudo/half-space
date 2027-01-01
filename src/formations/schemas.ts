import { z } from 'zod'

export const positionIdSchema = z.enum(['GK', 'DL', 'DC', 'DR', 'WBL', 'WBR', 'DM', 'ML', 'MC', 'MR', 'AML', 'AMC', 'AMR', 'ST'])

export const phaseSchema = z.enum(['inPossession', 'outOfPossession'])

const percentage = z.number().min(0).max(100)

const positionSchema = z.strictObject({
  labels: z.strictObject({ normal: z.string().min(1), fm: positionIdSchema }),
  spokenName: z.string().min(1),
  line: z.enum(['defence', 'midfield', 'attack']),
  yCoordinates: z.strictObject({
    inPossession: percentage,
    outOfPossession: percentage,
  }),
  xCoordinates: z.strictObject({
    1: z.tuple([percentage]),
    2: z.tuple([percentage, percentage]).optional(),
    3: z.tuple([percentage, percentage, percentage]).optional(),
  }),
})

export const positionsSchema = z.record(positionIdSchema, positionSchema)

const formationSchema = z.strictObject({
  id: z.string().min(1),
  names: z.strictObject({ fm: z.string().min(1), normal: z.string().min(1).optional() }),
  outfieldPositions: z.array(positionIdSchema.exclude(['GK'])).length(10),
})

export const formationsSchema = z.array(formationSchema)

const roleSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  phase: phaseSchema,
  positions: z.array(positionIdSchema).nonempty(),
  outerCentreBacksOnly: z.boolean().optional(),
  summary: z.string().min(1),
})

export const rolesSchema = z.array(roleSchema)

const roleByPosition = z.record(positionIdSchema, z.string().min(1))

export const defaultRolesSchema = z.strictObject({
  inPossession: roleByPosition,
  outOfPossession: roleByPosition,
  inPossessionWhenShared: z.partialRecord(
    positionIdSchema,
    z.strictObject({ oddOneOut: z.enum(['leftmost', 'rightmost']), role: z.string().min(1) }),
  ),
})

export type PositionId = z.infer<typeof positionIdSchema>
export type Phase = z.infer<typeof phaseSchema>
export type Position = z.infer<typeof positionSchema>
export type Formation = z.infer<typeof formationSchema>
export type Role = z.infer<typeof roleSchema>
