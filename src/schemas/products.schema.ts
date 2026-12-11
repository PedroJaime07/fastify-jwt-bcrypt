import { z } from "zod"

const createProductSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  price: z.string().regex(/^(0|[1-9]\d*)\.\d{2}$/)
})

const updateProductSchema = createProductSchema.partial().refine((data) => Object.keys(data).length > 0, 
  {
    message: 'Informe pelo menos um campo para atualizar'
  }
)

type CreateProductData = z.infer<typeof createProductSchema>
type UpdateproductData = z.infer<typeof updateProductSchema>

const productParamsSchema = z.object({
  id: z.coerce.number().int().positive()
})


export const productSchema = {createProductSchema, productParamsSchema, updateProductSchema}
export type {CreateProductData, UpdateproductData}