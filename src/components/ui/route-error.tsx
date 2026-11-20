'use client';
import Link from 'next/link';
import {ErrorState} from './error-state';
import {Button} from './button';
export function RouteError({reset}:{reset:()=>void}){return <main className="mx-auto max-w-[600px] px-torch-16 py-torch-40"><ErrorState title="This page could not load" description="Please try again in a moment." action={<div className="flex flex-wrap justify-center gap-torch-12"><Button onClick={reset}>Try again</Button><Link href="/" className="torch-button torch-button-ghost torch-button-md">Back to Home</Link></div>}/></main>;}
