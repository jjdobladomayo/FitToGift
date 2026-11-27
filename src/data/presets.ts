import type { AuditConfig } from '../types/game';

export interface ConfigPreset {
  id: string;
  label: string;
  description: string;
  config: AuditConfig;
}

export const DEFAULT_CONFIG: AuditConfig = {
  title: 'Auditoría Navideña 2026',
  subtitle: 'Completa la inspección navideña para desbloquear tu certificado y el regalo.',
  recipient: 'Afortunado/a',
  gridSize: 12,
  difficulty: 'normal',
  wordMaskMode: 'mezclada',
  words: [
    { id: 'w1', word: 'NAVIDAD', note: 'Espíritu festivo verificado al 100%.' },
    { id: 'w2', word: 'REGALO', note: 'Custodiado bajo sello dorado hasta finalizar.' },
    { id: 'w3', word: 'TURRON', note: 'Reserva energética navideña certificada.' },
    { id: 'w4', word: 'CARDIO', note: 'Correr por las compras de última hora cuenta.' },
    { id: 'w5', word: 'BRINDIS', note: 'Hidratación social aprobada con honores.' },
    { id: 'w6', word: 'POLVORON', note: 'Prueba de resistencia superada sin toser.' },
    { id: 'w7', word: 'ENTRENO', note: 'Compensación preventiva para las cenas.' },
    { id: 'w8', word: 'ZAPATILLAS', note: 'Equipamiento listo para los propósitos 2027.' },
    { id: 'w9', word: 'PASOS', note: 'Objetivo diario cumplido entre luces y escaparates.' },
    { id: 'w10', word: 'ESTRELLA', note: 'Guía oficial del cierre de ejercicio navideño.' },
  ],
  unlockMessage:
    '¡Lo conseguiste! Has superado las dos fases de la auditoría con nota y te has ganado oficialmente tu sorpresa.',
  giftTitle: 'Vale por una Experiencia Sorpresa 2026',
  giftMessage:
    'Tras superar con matrícula la Auditoría Navideña Fit-to-Gift, quedas oficialmente autorizado/a para canjear tu regalo especial junto con una cena navideña sin remordimientos.',
  giftCode: 'FTG-2026-ORO',
  sender: 'Comité Fit-to-Gift',
};

export const CONFIG_PRESETS: ConfigPreset[] = [
  {
    id: 'fit-to-gift',
    label: 'Fit-to-Gift 2026',
    description: '10 palabras equilibrando espíritu navideño y humor saludable.',
    config: DEFAULT_CONFIG,
  },
  {
    id: 'clasicos',
    label: 'Clásicos Navideños',
    description: '10 palabras tradicionales de Navidad en cuadrícula 12×12.',
    config: {
      title: 'Auditoría Clásica 2026',
      subtitle: 'Encuentra los elementos esenciales de estas fiestas para abrir tu vale.',
      recipient: 'Familia y Amigos',
      gridSize: 12,
      difficulty: 'normal',
      wordMaskMode: 'mezclada',
      words: [
        { id: 'c1', word: 'BELEN', note: 'Montado a tiempo y con todas las figuras.' },
        { id: 'c2', word: 'ABETO', note: 'Iluminación revisada sin luces fundidas.' },
        { id: 'c3', word: 'MAZAPAN', note: 'Control de calidad dulce superado.' },
        { id: 'c4', word: 'CAMPANA', note: 'Resonancia festiva en niveles óptimos.' },
        { id: 'c5', word: 'TRINEO', note: 'Logística nocturna lista para despegar.' },
        { id: 'c6', word: 'NOCHEBUENA', note: 'Mesa reservada y ambiente garantizado.' },
        { id: 'c7', word: 'REYES', note: 'Carta enviada antes de la fecha límite.' },
        { id: 'c8', word: 'UVAS', note: 'Doce unidades calibradas para medianoche.' },
        { id: 'c9', word: 'CHIMENEA', note: 'Calidez certificada en el salón.' },
        { id: 'c10', word: 'ROSCÓN', note: 'Sorpresa y haba en equilibrio perfecto.' },
      ],
      unlockMessage:
        '¡Enhorabuena! Has descifrado la sopa y el código navideño. Aquí tienes tu certificado oficial.',
      giftTitle: 'Regalo Especial de Navidad',
      giftMessage:
        'Has superado cada punto de la inspección tradicional. Este certificado desbloquea tu regalo físico bajo el árbol.',
      giftCode: 'NAVIDAD-2026',
      sender: 'Tu Amigo Invisible',
    },
  },
  {
    id: 'express',
    label: 'Express (6 palabras)',
    description: 'Partida rápida 10×10 ideal para abrir un regalo en persona.',
    config: {
      title: 'Auditoría Express 2026',
      subtitle: 'Seis palabras clave para validar tu pase directo al regalo.',
      recipient: 'Invitado/a Especial',
      gridSize: 10,
      difficulty: 'facil',
      wordMaskMode: 'mezclada',
      words: [
        { id: 'e1', word: 'REGALO', note: 'A un paso de cambiar de manos.' },
        { id: 'e2', word: 'FIESTA', note: 'Alegría validada para esta noche.' },
        { id: 'e3', word: 'DESEO', note: 'Registrado para el próximo año.' },
        { id: 'e4', word: 'ABRAZO', note: 'Imprescindible antes de abrir el sobre.' },
        { id: 'e5', word: 'BRINDIS', note: 'Copas listas para celebrar.' },
        { id: 'e6', word: 'MAGIA', note: 'Presente en cada detalle.' },
      ],
      unlockMessage:
        '¡Prueba superada en tiempo récord! Ya puedes abrir tu sorpresa.',
      giftTitle: 'Sobre Sorpresa Desbloqueado',
      giftMessage:
        'Auditoría exprés completada en tiempo récord. Ya puedes reclamar tu regalo oficial de Navidad 2026.',
      giftCode: 'EXPRESS-26',
      sender: 'Fit-to-Gift',
    },
  },
];
