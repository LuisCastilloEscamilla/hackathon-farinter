import express from 'express';
import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';

// Configuración gRPC
const PROTO_PATH = '../tareas.proto'; // Cambia la ruta al archivo .proto
const GRPC_SERVER = '172.16.2.231:50051'; // Cambia por la IP/host y puerto del microservicio

/**
 * Carga la definición del paquete gRPC desde el archivo proto especificado.
 *
 * @param {string} PROTO_PATH - Ruta al archivo .proto que define los servicios y mensajes gRPC.
 * @param {Object} options - Opciones de configuración para la carga del archivo proto.
 * @param {boolean} options.keepCase - Si es true, mantiene el case original de los nombres de campo.
 * @param {string|Function} options.longs - Define cómo se representan los valores long (por defecto como String).
 * @param {string|Function} options.enums - Define cómo se representan los valores enum (por defecto como String).
 * @param {boolean} options.defaults - Si es true, incluye valores por defecto en los objetos generados.
 * @param {boolean} options.oneofs - Si es true, agrega soporte para campos oneof en los mensajes.
 * @returns {Object} packageDefinition - Definición del paquete gRPC cargado desde el archivo proto.
 */
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});
const grpcProto = grpc.loadPackageDefinition(packageDefinition).tareas; // Cambia por el nombre del paquete definido en el proto

const grpcClient = new grpcProto.ServicioTareas(GRPC_SERVER, grpc.credentials.createInsecure()); // Cambia por el nombre del servicio

const aplicacion = express();
const PUERTO = process.env.PORT || 3000;

// Middleware para parsear JSON
aplicacion.use(express.json());

// Ruta de prueba básica
aplicacion.get('/', (peticion, respuesta) => {
  respuesta.json({ 
    mensaje: '¡Hola Mundo! Gateway de Tareas funcionando',
    timestamp: new Date().toISOString(),
    puerto: PUERTO
  });
});

aplicacion.get('/', (peticion, respuesta) => {
  respuesta.json({ 
    estado: 'ok',
    servicio: 'Gateway Tareas Express',
    version: '1.0.0'
  });
});

// Ejemplo de ruta que consume el microservicio gRPC
aplicacion.get('/tareas', (req, res) => {
  const { limite = 10, desplazamiento = 0 } = req.query;
  grpcClient.ListarTareas({ limite: Number(limite), desplazamiento: Number(desplazamiento) }, (error, respuesta) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json(respuesta);
  });
});

// GET /tareas/:id - Obtener tarea por ID
aplicacion.get('/tareas/:id', (req, res) => {
  grpcClient.ObtenerTarea({ id: req.params.id }, (error, tarea) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json(tarea);
  });
});

// POST /tareas - Crear nueva tarea
aplicacion.post('/tareas', (req, res) => {
  grpcClient.CrearTarea(req.body, (error, tarea) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json(tarea);
  });
});

// PUT /tareas/:id - Actualizar tarea completa
aplicacion.put('/tareas/:id', (req, res) => {
  grpcClient.ActualizarTarea({ id: req.params.id, ...req.body }, (error, tarea) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json(tarea);
  });
});

// PATCH /tareas/:id - Actualizar tarea parcial
aplicacion.patch('/tareas/:id', (req, res) => {
  // Se espera que los campos sean opcionales y envueltos en google.protobuf wrappers
  const { titulo, descripcion, prioridad, completada } = req.body;
  grpcClient.ModificarTarea({
    id: req.params.id,
    titulo: titulo !== undefined ? { value: titulo } : undefined,
    descripcion: descripcion !== undefined ? { value: descripcion } : undefined,
    prioridad: prioridad !== undefined ? { value: prioridad } : undefined,
    completada: completada !== undefined ? { value: completada } : undefined
  }, (error, tarea) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json(tarea);
  });
});

// DELETE /tareas/:id - Eliminar tarea
aplicacion.delete('/tareas/:id', (req, res) => {
  grpcClient.EliminarTarea({ id: req.params.id }, (error, respuesta) => {
    if (error) return res.status(500).json({ error: error.message });
    res.json({ eliminado: true });
  });
});

aplicacion.listen(PUERTO, () => {
  console.log(`🚀 Servidor Express iniciado en puerto ${PUERTO}`);
  console.log(`📝 Visita http://localhost:${PUERTO} para verificar`);
  console.log(`💡 Implementa las rutas de tareas usando gRPC!`);
});