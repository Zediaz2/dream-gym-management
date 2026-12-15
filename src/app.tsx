export function formatCentavos(centavos: number): string {
  const pesos = centavos / 100;
  return Number.isInteger(pesos) ? `₱${pesos}` : `₱${pesos.toFixed(2)}`;
}

export function App() {
  return (
    <main class="shell">
      <section class="card">
        <span class="badge">Offline-First PWA</span>
        <h1>Dream Gym Management</h1>
        <p>Foundation ready. Next up: core data schema, local IndexedDB storage, and PIN login.</p>
      </section>
    </main>
  );
}
