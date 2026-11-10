import { PrismaClient, RolUsuario, TipoVehiculo, EstadoOrden, EstadoMotivo, TipoItem } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando Seed de datos para Mecánica Gordillo...');

  // 1. Usuario Administrador (Maxi)
  const passwordHash = await bcrypt.hash('AdminPassword2026!', 10);
  const admin = await prisma.usuario.upsert({
    where: { email: 'maxi@mecanicagordillo.com' },
    update: {
      passwordHash,
      nombre: 'Maxi Gordillo',
      rol: RolUsuario.ADMIN,
      activo: true,
    },
    create: {
      email: 'maxi@mecanicagordillo.com',
      passwordHash,
      nombre: 'Maxi Gordillo',
      rol: RolUsuario.ADMIN,
      activo: true,
    },
  });
  console.log(`✅ Administrador creado/actualizado: ${admin.email}`);

  // 2. Cliente de Prueba
  const cliente = await prisma.cliente.upsert({
    where: { id: 'cliente-demo-roberto' },
    update: {
      nombre: 'Roberto Carlos Fernández',
      telefono: '+5493804556677',
      email: 'roberto.fernandez@gmail.com',
      localidad: 'La Rioja Capital',
      direccion: 'Av. San Nicolás de Bari 450',
    },
    create: {
      id: 'cliente-demo-roberto',
      nombre: 'Roberto Carlos Fernández',
      telefono: '+5493804556677',
      email: 'roberto.fernandez@gmail.com',
      localidad: 'La Rioja Capital',
      direccion: 'Av. San Nicolás de Bari 450',
    },
  });
  console.log(`✅ Cliente de prueba creado: ${cliente.nombre}`);

  // 3. Vehículo 1: Auto Mercosur (Toyota Corolla)
  const auto = await prisma.vehiculo.upsert({
    where: { patente: 'AA 123 BB' },
    update: {
      marca: 'Toyota',
      modelo: 'Corolla 2.0 SEG',
      anio: 2021,
      tipo: TipoVehiculo.AUTO,
      combustible: 'Nafta',
      kilometrajeActual: 48500,
      sinPatenteEnTramite: false,
    },
    create: {
      patente: 'AA 123 BB',
      marca: 'Toyota',
      modelo: 'Corolla 2.0 SEG',
      anio: 2021,
      tipo: TipoVehiculo.AUTO,
      combustible: 'Nafta',
      kilometrajeActual: 48500,
      sinPatenteEnTramite: false,
    },
  });

  // 4. Vehículo 2: Moto Tradicional (Honda Tornado)
  const moto = await prisma.vehiculo.upsert({
    where: { patente: '123 AAA' },
    update: {
      marca: 'Honda',
      modelo: 'Tornado XR 250',
      anio: 2015,
      tipo: TipoVehiculo.MOTO,
      combustible: 'Nafta',
      kilometrajeActual: 18200,
      sinPatenteEnTramite: false,
    },
    create: {
      patente: '123 AAA',
      marca: 'Honda',
      modelo: 'Tornado XR 250',
      anio: 2015,
      tipo: TipoVehiculo.MOTO,
      combustible: 'Nafta',
      kilometrajeActual: 18200,
      sinPatenteEnTramite: false,
    },
  });

  // Asignar titularidad actual
  await prisma.vehiculoTitular.upsert({
    where: { id: 'titular-auto-roberto' },
    update: { esActual: true },
    create: {
      id: 'titular-auto-roberto',
      vehiculoId: auto.id,
      clienteId: cliente.id,
      esActual: true,
    },
  });

  await prisma.vehiculoTitular.upsert({
    where: { id: 'titular-moto-roberto' },
    update: { esActual: true },
    create: {
      id: 'titular-moto-roberto',
      vehiculoId: moto.id,
      clienteId: cliente.id,
      esActual: true,
    },
  });
  console.log('✅ Vehículos y titulares asociados exitosamente.');

  // 5. Orden de Servicio Inicial con Cotización Dual (para Toyota Corolla)
  const hoyStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const codigoOrden = `#${hoyStr}0001`;

  // Asegurar registro de secuencia diaria
  await prisma.secuenciaDiariaOrden.upsert({
    where: { fecha: hoyStr },
    update: { ultimoNumero: 1 },
    create: { fecha: hoyStr, ultimoNumero: 1 },
  });

  // Items y cálculos para Motivo 1 (Service Completo)
  const m1Item1Base = 45000;
  const m1Item1Subtotal = m1Item1Base * 1.21; // 54450

  const m1Item2Base = 12000;
  const m1Item2Subtotal = m1Item2Base * 1.21; // 14520

  const m1Item3Base = 25000;
  const m1Item3Subtotal = m1Item3Base * 1.21; // 30250

  // Items y cálculos para Motivo 2 (Frenos Delanteros con 10% desc)
  const m2Item1Base = 38000 * 0.9; // 34200
  const m2Item1Subtotal = m2Item1Base * 1.21; // 41382

  const m2Item2Base = 20000;
  const m2Item2Subtotal = m2Item2Base * 1.21; // 24200

  const totalCotizado = m1Item1Subtotal + m1Item2Subtotal + m1Item3Subtotal + m2Item1Subtotal + m2Item2Subtotal;
  const totalAprobado = 0; // Inicialmente PENDIENTE

  const orden = await prisma.ordenServicio.upsert({
    where: { codigoOrden },
    update: {
      totalCotizado,
      totalAprobado,
      estado: EstadoOrden.COTIZADO,
    },
    create: {
      codigoOrden,
      vehiculoId: auto.id,
      clienteId: cliente.id,
      usuarioId: admin.id,
      estado: EstadoOrden.COTIZADO,
      kilometrajeIngreso: 48500,
      nivelCombustible: '1/2',
      totalCotizado,
      totalAprobado,
      hashToken: 'orden_demo_hash_abc123',
      observacionesRecepcion: 'Cliente manifiesta ruido al frenar en velocidad y solicita service periódico.',
      motivos: {
        create: [
          {
            titulo: 'Service Completo 50.000 KM',
            diagnostico: 'Cambio preventivo de aceite y filtros de motor y cabina.',
            estado: EstadoMotivo.PENDIENTE,
            ordenVisual: 1,
            items: {
              create: [
                {
                  tipo: TipoItem.REPUESTO,
                  descripcion: 'Aceite Sintético Motul 5W30 (4L)',
                  precioUnitario: 45000,
                  cantidad: 1,
                  descuentoPorcentaje: 0,
                  baseImponible: m1Item1Base,
                  impuestoPorcentaje: 21,
                  subtotal: m1Item1Subtotal,
                },
                {
                  tipo: TipoItem.REPUESTO,
                  descripcion: 'Filtro de Aceite Original Toyota',
                  precioUnitario: 12000,
                  cantidad: 1,
                  descuentoPorcentaje: 0,
                  baseImponible: m1Item2Base,
                  impuestoPorcentaje: 21,
                  subtotal: m1Item2Subtotal,
                },
                {
                  tipo: TipoItem.MANO_DE_OBRA,
                  descripcion: 'Mano de obra cambio de fluidos y revisión general',
                  precioUnitario: 25000,
                  cantidad: 1,
                  descuentoPorcentaje: 0,
                  baseImponible: m1Item3Base,
                  impuestoPorcentaje: 21,
                  subtotal: m1Item3Subtotal,
                },
              ],
            },
          },
          {
            titulo: 'Frenos Delanteros',
            diagnostico: 'Pastillas delanteras con 85% de desgaste. Discos aptos para rectificado.',
            estado: EstadoMotivo.PENDIENTE,
            ordenVisual: 2,
            items: {
              create: [
                {
                  tipo: TipoItem.REPUESTO,
                  descripcion: 'Pastillas de Freno Cerámicas Fras-le',
                  precioUnitario: 38000,
                  cantidad: 1,
                  descuentoPorcentaje: 10,
                  baseImponible: m2Item1Base,
                  impuestoPorcentaje: 21,
                  subtotal: m2Item1Subtotal,
                },
                {
                  tipo: TipoItem.MANO_DE_OBRA,
                  descripcion: 'Rectificado de Discos y Colocación',
                  precioUnitario: 20000,
                  cantidad: 1,
                  descuentoPorcentaje: 0,
                  baseImponible: m2Item2Base,
                  impuestoPorcentaje: 21,
                  subtotal: m2Item2Subtotal,
                },
              ],
            },
          },
        ],
      },
    },
  });

  console.log(`✅ Orden de servicio demo creada: ${orden.codigoOrden} (Cotizado: $ ${totalCotizado.toLocaleString('es-AR')})`);
  console.log('🏁 Seed completado con éxito.');
}

main()
  .catch((e) => {
    console.error('❌ Error en Seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
