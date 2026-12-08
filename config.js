'use strict';
/* Turno Nocturno · Datos: tiempos, personajes, dificultades e historias */

const HOUR = 35;                    // segundos reales por hora de juego (12 AM -> 6 AM = 3,5 min)
const FLASHES = 3;                  // flashes por noche

/* Personajes: recorrido de cámaras (al final del recorrido = en la puerta).
   stageRoute: recorrido cuando arrancan desde el escenario (ver DIFFS.fromStage).
   pan: de qué lado se escuchan sus movimientos con auriculares (-1 izquierda, 1 derecha).
   breakMul: cuánto más (o menos) que el resto rompe las cámaras por las que pasa */
const CHARS = {
  bigotes:  { name: 'Bigotes',  route: [6, 5, 4, 3, 2, 1], stageRoute: [6, 5, 4, 3, 2, 1], breakMul: 1,   side: null, moveMul: 1,    atkMul: 1,   pitch: 1,   pan: 0,
              intro: 'Bigotes, el chef, recorre todo el local desde el escenario (CAM 6) y puede llegar por cualquiera de las dos puertas.' },
  cebollin: { name: 'Cebollín', route: [3, 7],             stageRoute: [6, 5, 4, 3, 7],    breakMul: .7,  side: 'L',  moveMul: 1.25, atkMul: 1.1, pitch: .75, pan: -.55, shadow: true,
              intro: 'Cebollín se arrastra desde el depósito por el conducto (CAM 7) y sale por la puerta izquierda. En cámara casi no se ve: busca sus ojos.' },
  rallado:  { name: 'Rallado',  route: [4, 2, 1],          stageRoute: [6, 5, 4, 2, 1],    breakMul: 1.6, side: 'R',  moveMul: .75,  atkMul: .8,  pitch: 1.35, pan: .55,
              intro: 'Rallado sale de la cocina y corre por el pasillo de servicio hasta la puerta derecha. Es el más rápido y el que menos espera.' },
};

/* Dificultades. Cada arreglo tiene un valor por noche [1, 2, 3].
   ai: 0–20 (0 = no aparece) · attack: [mín, máx] segundos en la puerta antes de entrar
   retreat: [mín, máx] cámaras que retrocede al chocar con la puerta cerrada
   flashBack: [mín, máx] cámaras que retrocede con un flash · jitter: aleatoriedad del ritmo de movimiento
   fromStage: si esa noche los tres arrancan en el escenario (CAM 6); el flash y los rebotes pueden devolverlos hasta ahí
   camBreak.chance: probabilidad de que un animatrónico rompa la cámara a la que llega (por noche)
   camBreak.repair: segundos manteniendo «Reparar» para arreglarla · camBreak.max: cámaras rotas a la vez */
const DIFFS = {
  facil: {
    label: 'Fácil',
    ai: { bigotes: [5, 10, 15], cebollin: [0, 3, 5], rallado: [0, 0, 4] },
    bonus: [0, .5, 1], move: [5, 4.6, 4.2], drain: [1, 1.15, 1.3],
    attack: [[7, 7], [5.5, 5.5], [4.5, 4.5]],
    retreat: [4, 5], flashBack: [1, 1], jitter: .2,
    fromStage: [false, false, false],
    camBreak: { chance: [.06, .08, .1], repair: 2.5, max: 2 },
  },
  normal: {
    label: 'Normal',
    ai: { bigotes: [8, 12, 16], cebollin: [4, 7, 10], rallado: [0, 6, 10] },
    bonus: [.5, .75, 1], move: [4.6, 4.3, 4], drain: [1.7, 1.8, 1.9],
    attack: [[6, 6], [5, 5], [4, 4]],
    retreat: [3, 5], flashBack: [1, 1], jitter: .25,
    fromStage: [false, false, true],
    camBreak: { chance: [.1, .13, .16], repair: 3, max: 3 },
  },
  dificil: {
    label: 'Difícil',
    ai: { bigotes: [11, 15, 18], cebollin: [7, 10, 12], rallado: [6, 9, 12] },
    bonus: [.75, 1, 1], move: [4.2, 3.9, 3.6], drain: [1.8, 1.9, 2.0],
    attack: [[2.5, 7], [2.2, 6], [2, 5]],
    retreat: [1, 6], flashBack: [1, 3], jitter: .5,
    fromStage: [false, false, true],
    camBreak: { chance: [.14, .18, .22], repair: 3.5, max: 3 },
  },
};

const NIGHT_MSG = [
  'Bienvenido a tu primer turno en la Pizzería Medianoche. Los animatrónicos a veces salen a «pasear» de noche. Vigila las cámaras, usa las luces del pasillo y cierra la puerta si alguien se acerca. Tienes 3 flashes por noche y la energía es limitada.',
  'Anoche te fue bien. Hoy están más inquietos: se mueven más rápido y esperan menos en la puerta.',
  'Última noche de la semana. No dejan de mirar hacia la oficina. Escucha los pasos, gasta bien los flashes y aguanta hasta las 6.',
];
const STAGE_NOTE = 'Esta noche los tres arrancan juntos desde el escenario (CAM 6), y el flash puede devolverlos hasta ahí.';
const BREAK_NOTE = 'Al pasar, a veces rompen la cámara donde están y solo verás estática. Mírala y mantén presionado «Reparar» (o la tecla R) hasta que vuelva la señal.';
const HARD_NOTE = 'Dificultad Difícil: nadie sabe cuánto esperan en la puerta ni hasta dónde retroceden, y cada flash los empuja entre 1 y 3 cámaras.';

const CAM_NAMES = { 6: 'Escenario', 5: 'Comedor', 4: 'Cocina', 3: 'Depósito', 2: 'Pasillo principal', 1: 'Entrada a la oficina', 7: 'Conducto de ventilación' };

/* Historias de derrota: se elige una al azar entre las que encajan con cómo perdiste.
   {k} = nombre de quien te atrapó. w = peso (las más específicas pesan más). */
const DEFEATS = [
  { w: 2, when: c => c.killer === 'bigotes' && !c.powerOut,
    text: 'Bigotes te encontró con la bandeja vacía y susurró «pedido listo». Cuando te subió a ella entendiste qué había llevado siempre en esa bandeja: a cada guardia que no llegó a las seis.' },
  { w: 3, when: c => c.killer === 'cebollin' && c.cams,
    text: 'Cebollín salió del conducto de ventilación justo cuando mirabas la cámara equivocada. Las grabaciones de la semana lo muestran en un rincón de cada noche, quieto, mirando hacia la oficina. Te observaba desde tu primer turno.' },
  { w: 2, when: c => c.killer === 'cebollin',
    text: 'Se te llenaron los ojos de lágrimas antes de verlo. Cebollín no hace ruido: solo deja un olor ácido que llena la oficina un segundo antes de que se abra la rejilla. Cuando entendiste que no llorabas de miedo, ya era tarde.' },
  { w: 2, when: c => c.killer === 'rallado',
    text: 'Rallado no caminó: se deslizó por el piso como si el queso derretido lo empujara. A la mañana, los de limpieza encontraron un rastro amarillo y pegajoso desde la cocina hasta tu silla… y tu credencial, rallada en tiras finísimas.' },
  { w: 2, when: c => c.killer === 'rallado',
    text: 'El chirrido del rallador sonó primero lejos, después en el pasillo, después del otro lado de la puerta. Rallado no espera, no avisa y no negocia: para él, todo lo que entra a la cocina es un ingrediente.' },
  { w: 3, when: c => c.flashes === 0 && !c.powerOut,
    text: 'Los tres flashes se habían agotado y {k} ya estaba en el umbral. Lo último que viste antes de la oscuridad fue tu propio reflejo en sus ojos de vidrio: pálido, sudado y con un gorro de chef que no recordabas haberte puesto.' },
  { w: 4, when: c => c.powerOut,
    text: 'La energía llegó a cero y escuchaste el gorro de chef rozar la puerta. Bigotes entró con el sonido de una campanita de mostrador: ding. El pedido estaba listo.' },
  { w: 3, when: c => c.powerOut,
    text: 'Sin luz, la cajita musical del escenario empezó a sonar sola. Contaste las notas para no pensar. Bigotes esperó con paciencia a que terminara la canción antes de entrar: era de buena educación.' },
  { w: 5, when: c => c.together,
    text: 'Cebollín y Rallado aparecieron juntos, uno en cada puerta, como si se hubieran puesto de acuerdo. Habló primero Cebollín, con voz de radio vieja: «mesa para uno». Rallado solo se rió.' },
  { w: 1, when: () => true,
    text: 'Mientras {k} te arrastraba hacia la cocina, viste en el piso un ticket viejo con tu nombre, escrito hace diez años. La letra era la tuya. Nunca habías estado en Medianoche… o nunca te dejaron recordarlo.' },
  { w: 2, when: c => c.killer === 'bigotes',
    text: 'Bigotes te ofreció la «pizza de la casa» con una sonrisa rota. Tenía queso, salsa y algo crujiente que preferiste no mirar. Le dijiste que no tenías hambre. Él insistió.' },
  { w: 1, when: () => true,
    text: 'Antes de que {k} cruzara la puerta recordaste la carpeta del depósito: la última página era una foto tuya, sentado en esta misma silla. La fecha era la de hoy. La hora también.' },
  { w: 5, when: c => c.hour >= 5 && c.all3,
    text: 'A las 5:59 las cámaras mostraron a los tres mirando directo al lente. En el segundo exacto en que el reloj iba a marcar las 6:00, sonrieron a la vez… y el reloj volvió a marcar las 12.' },
  { w: 3, when: c => c.hour >= 5 && !c.all3,
    text: 'Faltaba tan poco que ya se escuchaba el camión del reparto afuera. {k} también lo escuchó, y decidió que no iba a dejar el pedido sin entregar.' },
];

/* Finales: uno por dificultad */
const ENDINGS = {
  facil: {
    title: 'El gorro en el suelo',
    body: [
      'A las 6:00 en punto, Bigotes volvió al escenario como cada mañana. Pero esta vez, antes de quedarse quieto, se quitó el gorro de chef y lo dejó caer a propósito, justo frente a la cámara 6.',
      'Lo levantaste al salir. Adentro, cosida en la tela, había una etiqueta: «Para el próximo guardia». No era una rendición. Era una advertencia: ese gorro pasa de cabeza en cabeza, y ahora la siguiente es la tuya.',
      'El dueño te pagó la semana y te regaló una pizza grande. Al abrirla en casa encontraste una nota escrita con salsa sobre la tapa: «Gracias por quedarte hasta el final. Nadie se queda. Nos vemos la semana que viene. — B.»',
    ],
    ending: 'Final Fácil: «El gorro en el suelo». Prueba en Normal para saber más.',
  },
  normal: {
    title: 'El último cliente',
    body: [
      'A las 5:40 de la tercera noche, Cebollín te miró desde la rejilla del conducto y, por primera vez, retrocedió sin que usaras el flash. No huía: te estaba dejando pasar. Ya había elegido a otro.',
      'El dueño llegó al amanecer con dos cafés. Cuando vio la carpeta del depósito abierta sobre tu escritorio, se le cayó uno al piso. Él también había sido «el último cliente», hace diez años, la noche de la fiesta de cierre.',
      'Esa noche sobrevivió haciendo un trato: cada año traería a alguien nuevo para que Bigotes, Cebollín y Rallado tuvieran a quién servir. «Tú aguantaste», te dijo con la voz temblando. «Eso significa que este año el que se queda soy yo.» Te fuiste sin mirar atrás. Esa noche, Medianoche no abrió.',
    ],
    ending: 'Final Normal: «El último cliente». El final verdadero espera en Difícil.',
  },
  dificil: {
    title: 'El interruptor maestro',
    body: [
      'Faltando minutos para las 6, mientras Rallado arañaba la puerta derecha, recordaste un detalle de la cámara 4: un cable grueso que salía por detrás del horno y no iba a ningún enchufe.',
      'Al dar las 6 corriste a la cocina. Detrás del horno, cubierto de grasa y harina, había un interruptor maestro con una etiqueta escrita a mano: «NO APAGAR — FIESTA DE CIERRE». Lo bajaste.',
      'Todo se detuvo. Primero el zumbido de las luces, después el ventilador, después la cajita musical a mitad de nota. Y en el silencio se oyó algo que nadie había escuchado en diez años: tres suspiros largos, como de quien por fin termina su turno.',
      'Bigotes, Cebollín y Rallado quedaron sentados en el borde del escenario, uno al lado del otro, con los ojos apagados. El dueño vendió el local al mes. Tú te quedaste con el gorro de chef. A veces, de noche, todavía huele a pizza recién horneada.',
    ],
    ending: 'Final Difícil: «El interruptor maestro». El final verdadero.',
  },
};
