import { type ZodType, z } from 'zod'

export const tableSortDescriptorSchema = z.object({
  column: z.string().min(1),
  direction: z.enum(['ascending', 'descending']),
})

export function createTableDescriptorSchema(): z.ZodObject<{
  page: z.ZodNumber
  rowsPerPage: z.ZodNumber
  filterValue: z.ZodString
  sortDescriptor: z.ZodOptional<typeof tableSortDescriptorSchema>
}>
export function createTableDescriptorSchema<FetchData>(fetchDataSchema: ZodType<FetchData>): z.ZodObject<{
  page: z.ZodNumber
  rowsPerPage: z.ZodNumber
  filterValue: z.ZodString
  sortDescriptor: z.ZodOptional<typeof tableSortDescriptorSchema>
  fetchData: z.ZodOptional<ZodType<FetchData>>
}>
export function createTableDescriptorSchema<FetchData>(fetchDataSchema?: ZodType<FetchData>) {
  const baseSchema = z.object({
    page: z.number().int().min(1),
    rowsPerPage: z.number().int().min(1),
    filterValue: z.string(),
    sortDescriptor: tableSortDescriptorSchema.optional(),
  })

  if (!fetchDataSchema) {
    return baseSchema
  }

  return baseSchema.extend({
    fetchData: fetchDataSchema.optional(),
  })
}
