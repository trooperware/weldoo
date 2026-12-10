import {cache} from 'react';
import {cookies} from 'next/headers';
import {validZone,zoneCookie} from './local';

export const requestZone = cache(async () => validZone((await cookies()).get(zoneCookie)?.value));
