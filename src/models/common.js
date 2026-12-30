// Piezas comunes de los esquemas.

// JSON de la API: "id" como texto, sin "_id" ni "__v".
const toJSON = {
  virtuals: true,
  versionKey: false,
  transform: (doc, ret) => {
    delete ret._id;
    return ret;
  },
};

// autoIndex y autoCreate desactivados: mongoose lo intentaría una sola vez al cargar el modelo y, si MongoDB
// tarda en arrancar, no lo reintenta. Los índices los crea db.js al conectar.
const schemaOptions = { timestamps: true, toJSON, autoIndex: false, autoCreate: false };

const requiredText = (maxlength) => ({ type: String, required: true, trim: true, maxlength });

const uniqueItems = {
  validator: (items) => new Set(items.map(String)).size === items.length,
  message: '{PATH} no admite repetidos.',
};

module.exports = { schemaOptions, requiredText, uniqueItems };
