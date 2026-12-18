const SKALA = 4;
const S = 10n ** BigInt(SKALA);

export function desimal(teks: string | null | undefined): bigint {
  if (teks == null || teks === '') return 0n;
  const m = /^(-)?(\d+)(?:\.(\d{1,4}))?$/.exec(teks.trim());
  if (!m) throw new RangeError(`bukan angka desimal (maks. ${SKALA} desimal): ${teks}`);
  const nilai = BigInt(m[2]) * S + BigInt((m[3] ?? '').padEnd(SKALA, '0'));
  return m[1] ? -nilai : nilai;
}

export function bagiBulat(a: bigint, b: bigint): bigint {
  const negatif = a < 0n !== b < 0n;
  const x = a < 0n ? -a : a;
  const y = b < 0n ? -b : b;
  const q = (2n * x + y) / (2n * y);
  return negatif ? -q : q;
}

const duaDesimal = (pembilang: bigint, penyebut: bigint) => bagiBulat(pembilang * 100n, penyebut) * (S / 100n);

const hasilKali = (faktor: bigint[]) => faktor.reduce((a, b) => a * b, 1n);

export const kali = (...faktor: bigint[]) => duaDesimal(hasilKali(faktor), S ** BigInt(faktor.length));

export const persen = (p: bigint, ...faktor: bigint[]) =>
  duaDesimal(p * hasilKali(faktor), S ** BigInt(faktor.length + 1) * 100n);

export const maks = (a: bigint, b: bigint) => (a > b ? a : b);

export const jumlah = (xs: bigint[]) => xs.reduce((a, b) => a + b, 0n);

export function teks(x: bigint, digit = SKALA): string {
  const y = bagiBulat(x, 10n ** BigInt(SKALA - digit));
  const negatif = y < 0n;
  const a = negatif ? -y : y;
  const satuan = 10n ** BigInt(digit);
  const pecahan = digit > 0 ? `.${(a % satuan).toString().padStart(digit, '0')}` : '';
  return `${negatif ? '-' : ''}${a / satuan}${pecahan}`;
}
