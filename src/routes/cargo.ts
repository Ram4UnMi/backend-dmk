import express, { type NextFunction, type Request, type Response } from 'express';
import { auditCtx } from '../auth/audit';
import { izinkan } from '../auth/izin';
import { portAkses } from '../auth/port';
import { daftarOutgoing, daftarRatesOutgoing, simpanChecklist } from '../services/checklist';
import { buatStokSmu, daftarStokSmu, hapusStokSmu } from '../services/stokSmu';
import { hitungTtIncoming, simpanTtIncoming, ubahTtIncoming, voidTtIncoming } from '../services/ttIncoming';
import { hitungTtOutgoing, simpanTtOutgoing, ubahTtOutgoing, voidTtOutgoing } from '../services/ttOutgoing';
import { ok, okList } from '../utils/http';

type Handler = (req: Request, res: Response) => Promise<unknown>;
const jalan = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => {
  fn(req, res).catch(next);
};

export const ttOutgoingRouter = express.Router();
const TT_OUT = 'CG.OUT.TT';

ttOutgoingRouter.post('/hitung', izinkan(TT_OUT, 'ADD'), jalan(async (req, res) => {
  ok(res, await hitungTtOutgoing(req.body, await portAkses(req)));
}));
ttOutgoingRouter.post('/', izinkan(TT_OUT, 'ADD'), jalan(async (req, res) => {
  ok(res, await simpanTtOutgoing(req.body, await portAkses(req), auditCtx(req)), 201);
}));
ttOutgoingRouter.patch('/:id', izinkan(TT_OUT, 'EDIT'), jalan(async (req, res) => {
  ok(res, await ubahTtOutgoing(req.params.id, req.body, await portAkses(req), auditCtx(req)));
}));
ttOutgoingRouter.post('/:id/void', izinkan(TT_OUT, 'VOID'), jalan(async (req, res) => {
  ok(res, await voidTtOutgoing(req.params.id, req.body, await portAkses(req), auditCtx(req)));
}));

export const ttIncomingRouter = express.Router();
const TT_IN = 'CG.IN.TT';

ttIncomingRouter.post('/hitung', izinkan(TT_IN, 'ADD'), jalan(async (req, res) => {
  ok(res, await hitungTtIncoming(req.body, await portAkses(req)));
}));
ttIncomingRouter.post('/', izinkan(TT_IN, 'ADD'), jalan(async (req, res) => {
  ok(res, await simpanTtIncoming(req.body, await portAkses(req), auditCtx(req)), 201);
}));
ttIncomingRouter.patch('/:id', izinkan(TT_IN, 'EDIT'), jalan(async (req, res) => {
  ok(res, await ubahTtIncoming(req.params.id, req.body, await portAkses(req), auditCtx(req)));
}));
ttIncomingRouter.post('/:id/void', izinkan(TT_IN, 'VOID'), jalan(async (req, res) => {
  ok(res, await voidTtIncoming(req.params.id, req.body, await portAkses(req), auditCtx(req)));
}));

export const cargoRouter = express.Router();
const LIHAT_OUTGOING: [string, string][] = [
  ['/checklist-outgoing', 'CG.OUT.CHECKLIST'],
  ['/checklist-warehouse', 'CG.OUT.CHECKLIST_WH'],
  ['/monitoring-outgoing', 'CG.OUT.MONITORING'],
];
for (const [url, menu] of LIHAT_OUTGOING) {
  cargoRouter.get(url, izinkan(menu, 'VIEW'), jalan(async (req, res) => {
    const { rows, meta } = await daftarOutgoing(req.query, await portAkses(req));
    okList(res, rows, meta);
  }));
}
cargoRouter.put('/checklist-outgoing', izinkan('CG.OUT.CHECKLIST', 'EDIT'), jalan(async (req, res) => {
  ok(res, await simpanChecklist('OUTGOING', req.body, await portAkses(req), auditCtx(req)));
}));
cargoRouter.put('/checklist-warehouse', izinkan('CG.OUT.CHECKLIST_WH', 'EDIT'), jalan(async (req, res) => {
  ok(res, await simpanChecklist('WAREHOUSE', req.body, await portAkses(req), auditCtx(req)));
}));
cargoRouter.get('/list-rates-outgoing', izinkan('CG.OUT.LIST_RATES', 'VIEW'), jalan(async (req, res) => {
  const { rows, meta } = await daftarRatesOutgoing(req.query, await portAkses(req));
  okList(res, rows, meta);
}));

const STOK = 'CG.OUT.STOK_SMU';
cargoRouter.get('/daftar-stok-smu', izinkan(STOK, 'VIEW'), jalan(async (req, res) => {
  const { rows, meta } = await daftarStokSmu(req.query, await portAkses(req));
  okList(res, rows, meta);
}));
cargoRouter.post('/stok-smu', izinkan(STOK, 'ADD'), jalan(async (req, res) => {
  ok(res, await buatStokSmu(req.body, await portAkses(req), auditCtx(req)), 201);
}));
cargoRouter.delete('/stok-smu/:id', izinkan(STOK, 'DELETE'), jalan(async (req, res) => {
  ok(res, await hapusStokSmu(req.params.id, await portAkses(req), auditCtx(req)));
}));
