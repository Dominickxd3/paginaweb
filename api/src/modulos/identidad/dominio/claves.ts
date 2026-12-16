import { randomInt } from 'node:crypto';
import { z } from 'zod';

const comunes = ['123456789012', 'contrasena12', 'contraseña12', 'password1234', 'qwertyuiop12', 'grupopecuario', 'administrador', 'administrador1'];

export const esquemaDeClave = z.string()
  .min(12, 'Usa al menos 12 caracteres')
  .max(128, 'Máximo 128 caracteres')
  .refine((c) => new Set(c).size >= 5, 'Usa caracteres más variados')
  .refine((c) => !comunes.includes(c.toLowerCase()), 'Esa clave es muy común');

// Sin letras ni números que se confundan al leerlos
const legibles = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const textoAlAzar = (largo: number, alfabeto = legibles) => Array.from({ length: largo }, () => alfabeto[randomInt(alfabeto.length)]).join('');
export const claveTemporal = () => textoAlAzar(16);
