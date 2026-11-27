'use server';
import 'server-only';
import type { Login, Logout, Register } from '@stella-shop/contracts';
import { notAvailableYet } from '@/lib/data/not-implemented';

export const login: Login = async () => notAvailableYet();

export const register: Register = async () => notAvailableYet();

export const logout: Logout = async () => notAvailableYet();
