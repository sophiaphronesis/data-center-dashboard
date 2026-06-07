import { schema, table, t } from 'spacetimedb/server';

const spacetimedb = schema({
  reading: table(
    { public: true },
    {
      metric: t.string(),        // "noise", "water", "electricity", "price"
      value: t.f64(),            // numeric value
      unit: t.string(),          // "dB", "mg/L", "kWh", "$"
      timestamp: t.i64(),        // milliseconds since epoch
      location: t.string(),      // e.g., "Data Center A"
    }
  ),
});
export default spacetimedb;

export const init = spacetimedb.init(_ctx => {
  // Called when the module is initially published
});

export const onConnect = spacetimedb.clientConnected(_ctx => {
  // Called every time a new client connects
});

export const onDisconnect = spacetimedb.clientDisconnected(_ctx => {
  // Called every time a client disconnects
});

export const addReading = spacetimedb.reducer(
  { metric: t.string(), value: t.f64(), unit: t.string(), location: t.string(), timestamp: t.i64() },
  (ctx, { metric, value, unit, location, timestamp }) => {
    ctx.db.reading.insert({
      metric,
      value,
      unit,
      timestamp,
      location,
    });
  }
);
