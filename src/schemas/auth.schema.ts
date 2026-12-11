import { z } from "zod";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(255),

  email: z.email(),

  password: z.string().min(8).max(72),
});

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
})

export type RegisterSchema = z.infer<typeof registerSchema>
export type LoginSchema = z.infer<typeof loginSchema>

export const userSchema = {registerSchema, loginSchema}
