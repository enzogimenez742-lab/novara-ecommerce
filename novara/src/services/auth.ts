import { DEMO_ACCOUNTS } from '@/data/accounts';
import { hashPassword, randomSalt, verifyPassword } from '@/lib/crypto';
import { AppError } from '@/lib/errors';
import { isValidEmail, isValidPhone, isValidZip, passwordError } from '@/lib/validation';
import { randomId } from '@/lib/format';
import { useDb } from '@/store/db';
import { useSession } from '@/store/client';
import { delay } from './net';
import type { Address, User } from '@/types';

/** Crea las cuentas de demostración si todavía no existen. Se ejecuta al iniciar la app. */
export async function seedDemoAccounts(): Promise<void> {
  for (const account of DEMO_ACCOUNTS) {
    const exists = useDb.getState().users.some((u) => u.email === account.email);
    if (exists) continue;
    const salt = randomSalt();
    useDb.getState().addUser({
      id: randomId('usr'),
      name: account.name,
      email: account.email,
      phone: account.phone,
      role: account.role,
      salt,
      passwordHash: await hashPassword(account.password, salt),
      addresses: account.addresses,
      createdAt: new Date().toISOString(),
    });
  }
}

export interface RegisterInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export const authApi = {
  register: (input: RegisterInput) =>
    delay(async () => {
      const name = input.name.trim();
      if (name.length < 3) throw new AppError('Ingresá tu nombre completo.', 'validation');
      if (!isValidEmail(input.email)) throw new AppError('El correo no tiene un formato válido.', 'validation');
      if (!isValidPhone(input.phone)) throw new AppError('El teléfono no es válido.', 'validation');
      const pwError = passwordError(input.password);
      if (pwError) throw new AppError(pwError, 'validation');

      const salt = randomSalt();
      const user: User = {
        id: randomId('usr'),
        name,
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim(),
        role: 'cliente',
        salt,
        passwordHash: await hashPassword(input.password, salt),
        addresses: [],
        createdAt: new Date().toISOString(),
      };
      useDb.getState().addUser(user); // lanza AppError si el correo ya existe
      useSession.getState().login(user.id);
      return user;
    }),

  login: (email: string, password: string) =>
    delay(async () => {
      const normalized = email.trim().toLowerCase();
      const user = useDb.getState().users.find((u) => u.email === normalized);
      // Mensaje genérico: no revela si el correo existe.
      const invalid = new AppError('Correo o contraseña incorrectos.', 'validation');
      if (!user) throw invalid;
      const ok = await verifyPassword(password, user.salt, user.passwordHash);
      if (!ok) throw invalid;
      useSession.getState().login(user.id);
      return user;
    }),

  logout: () => useSession.getState().logout(),

  updateProfile: (userId: string, patch: { name: string; phone: string }) =>
    delay(() => {
      if (patch.name.trim().length < 3) throw new AppError('El nombre es demasiado corto.', 'validation');
      if (!isValidPhone(patch.phone)) throw new AppError('El teléfono no es válido.', 'validation');
      useDb.getState().updateUser(userId, { name: patch.name.trim(), phone: patch.phone.trim() });
    }),

  saveAddress: (userId: string, address: Omit<Address, 'id'> & { id?: string }) =>
    delay(() => {
      if (!address.street.trim() || !address.city.trim() || !address.province.trim()) {
        throw new AppError('Completá calle, localidad y provincia.', 'validation');
      }
      if (!isValidZip(address.zip)) throw new AppError('El código postal no es válido.', 'validation');
      const user = useDb.getState().users.find((u) => u.id === userId);
      if (!user) throw new AppError('Usuario no encontrado.', 'not_found');
      const saved: Address = { ...address, id: address.id ?? randomId('adr') };
      const addresses = address.id
        ? user.addresses.map((a) => (a.id === saved.id ? saved : a))
        : [...user.addresses, saved];
      useDb.getState().updateUser(userId, { addresses });
      return saved;
    }),

  removeAddress: (userId: string, addressId: string) =>
    delay(() => {
      const user = useDb.getState().users.find((u) => u.id === userId);
      if (!user) throw new AppError('Usuario no encontrado.', 'not_found');
      useDb.getState().updateUser(userId, { addresses: user.addresses.filter((a) => a.id !== addressId) });
    }),
};
