import defaultRolesJson from './defaultRoles.json'
import formationsJson from './formations.json'
import positionsJson from './positions.json'
import rolesJson from './roles.json'
import { defaultRolesSchema, formationsSchema, positionsSchema, rolesSchema } from './schemas'

export const positions = positionsSchema.parse(positionsJson)
export const formations = formationsSchema.parse(formationsJson)
export const roles = rolesSchema.parse(rolesJson)
export const defaultRoles = defaultRolesSchema.parse(defaultRolesJson)
