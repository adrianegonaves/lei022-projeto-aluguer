import { CliError, listVehicles, login, rentVehicle } from "./api.js";

function usage() {
  console.log(`Uso:
  npm run login -- <email> <password>
  npm run list
  npm run rent -- <vehicleId> <YYYY-MM-DD> <YYYY-MM-DD>`);
}

async function main() {
  const [command, ...args] = process.argv.slice(2);

  if (command === "login") {
    const [email, password] = args;
    if (!email || !password) {
      usage();
      process.exitCode = 1;
      return;
    }
    const user = await login(email, password);
    console.log(`Sessão iniciada: ${user.email} (${user.role})`);
    return;
  }

  if (command === "list") {
    const vehicles = await listVehicles();
    if (vehicles.length === 0) {
      console.log("Não há veículos.");
      return;
    }
    for (const vehicle of vehicles) {
      console.log(
        `#${vehicle.id} ${vehicle.brand} ${vehicle.model} · ${vehicle.plate} · ${vehicle.status} · ${Number(vehicle.dailyRate).toFixed(2)} €/dia`,
      );
    }
    return;
  }

  if (command === "rent") {
    const [vehicleId, startDate, endDate] = args;
    if (!vehicleId || !startDate || !endDate) {
      usage();
      process.exitCode = 1;
      return;
    }
    const rental = await rentVehicle(vehicleId, startDate, endDate);
    console.log(`Aluguer #${rental.id} criado. Total: ${Number(rental.totalPrice).toFixed(2)} €`);
    return;
  }

  usage();
  process.exitCode = 1;
}

main().catch((error) => {
  const message = error instanceof CliError ? error.message : "O comando falhou.";
  console.error(message);
  process.exitCode = 1;
});