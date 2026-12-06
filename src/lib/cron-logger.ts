import { prisma } from './prisma';

export async function logCron(task: string, status: 'ok' | 'error', message: string) {
  try {
    await prisma.cronLog.create({ data: { task, status, message } });
  } catch (err) {
    console.error('[cron-logger] DB write failed:', err);
  }
}
