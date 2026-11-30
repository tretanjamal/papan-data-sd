import { anakMenu } from './kerangka-dasbor.js';

export const menuSimulasi = (c, aktif) => anakMenu(c, aktif, [
  ['rehabilitasi', 'Rehabilitasi ruang', 'dasbor/simulasi/rehabilitasi/'],
  ['guru', 'Pemerataan guru', 'dasbor/simulasi/guru/'],
  ['penggabungan', 'Penggabungan sekolah', 'dasbor/simulasi/penggabungan/'],
  ['proyeksi', 'Proyeksi murid', 'dasbor/simulasi/proyeksi/'],
]);
