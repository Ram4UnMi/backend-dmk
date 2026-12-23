import express, { type NextFunction, type Request, type Response } from 'express';
import { izinkan } from '../auth/izin';
import { portAkses } from '../auth/port';
import { eksporRateMaskapaiJual } from '../services/eksporRate';

type Handler = (req: Request, res: Response) => Promise<unknown>;
const jalan = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => {
  fn(req, res).catch(next);
};

export const ratesRouter = express.Router();

// Ekspor Excel rate tujuan per maskapai per cabang. Impor sengaja belum ada.
ratesRouter.get(
  '/rate-maskapai-jual/ekspor-excel',
  izinkan('RT.OUT.MASKAPAI_JUAL', 'EXPORT'),
  jalan(async (req, res) => {
    const { buffer, namaFile } = await eksporRateMaskapaiJual(await portAkses(req), req.query);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${namaFile}"`);
    res.send(buffer);
  }),
);
