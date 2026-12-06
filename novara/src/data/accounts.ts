import type { Address, Role } from '@/types';

/**
 * CUENTAS DE DEMOSTRACIÓN.
 * Contraseñas de uso público solo para probar la aplicación localmente:
 *   Cliente: cliente@novara.demo / Demo2026
 *   Admin:   admin@novara.demo   / Admin2026
 */
export interface DemoAccount {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: Role;
  addresses: Address[];
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    name: 'Lucía Demo',
    email: 'cliente@novara.demo',
    password: 'Demo2026',
    phone: '+54 9 362 455-1200',
    role: 'cliente',
    addresses: [
      { id: 'adr-demo-1', label: 'Casa', recipient: 'Lucía Demo', street: 'Av. 9 de Julio 1450', city: 'Resistencia', province: 'Chaco', zip: '3500', phone: '+54 9 362 455-1200' },
    ],
  },
  {
    name: 'Administrador NOVARA',
    email: 'admin@novara.demo',
    password: 'Admin2026',
    phone: '+54 9 362 400-0000',
    role: 'admin',
    addresses: [],
  },
];
