// Sunucu tarafı: onaylanan aktivite için record() işlemini hazırlar ve
// admin onayını imzalar. Kullanıcı imzası sonradan cüzdanda atılır.
import { Account, Address, Keypair, Operation, TransactionBuilder, authorizeEntry, rpc, xdr, BASE_FEE } from "@stellar/stellar-sdk";
import type { ActivityType } from "@/types";

// contracts/src/lib.rs içindeki Activity adları
const CONTRACT_ACTIVITY: Record<ActivityType, string> = {
  BIKE_TO_WORK: "BikeToWork",
  RECYCLE: "Recycle",
  PLANT_TREE: "PlantTree",
  PUBLIC_TRANSPORT: "PublicTransport",
};

export class ChainError extends Error {
  code: "NO_ACCOUNT" | "PHOTO_USED";
  constructor(code: "NO_ACCOUNT" | "PHOTO_USED") {
    super(code);
    this.code = code;
  }
}

export async function buildRecordTx(o: {
  user: string;
  activity: ActivityType;
  proof: Buffer; // fotoğrafın SHA-256 özeti
  adminSecret: string;
  contractId: string;
  rpcUrl: string;
  networkPassphrase: string;
}): Promise<string> {
  const server = new rpc.Server(o.rpcUrl);
  const admin = Keypair.fromSecret(o.adminSecret);
  const account = await server.getAccount(o.user).catch((err) => {
    if (String(err?.message).includes("Account not found")) throw new ChainError("NO_ACCOUNT");
    throw err;
  });

  const invoke = (auth?: xdr.SorobanAuthorizationEntry[]) =>
    Operation.invokeContractFunction({
      contract: o.contractId,
      function: "record",
      args: [
        new Address(o.user).toScVal(),
        xdr.ScVal.scvVec([xdr.ScVal.scvSymbol(CONTRACT_ACTIVITY[o.activity])]),
        xdr.ScVal.scvBytes(o.proof),
      ],
      auth,
    });
  const draft = () =>
    new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: o.networkPassphrase });

  // 1) Hangi onayların gerektiğini öğren. draft() sıra numarasını artırmasın diye kopya hesapla.
  const sequence = account.sequenceNumber();
  const sim = await server.simulateTransaction(draft().addOperation(invoke()).setTimeout(180).build());
  if (rpc.Api.isSimulationError(sim)) {
    if (sim.error.includes("Error(Contract, #1)")) throw new ChainError("PHOTO_USED");
    throw new Error("Simülasyon hatası: " + sim.error);
  }

  // 2) Admin onayını imzala (kullanıcınınki işlem imzasıyla gelir), yeniden hazırla.
  const validUntil = sim.latestLedger + 60; // ~5 dakika
  const auth = await Promise.all(
    (sim.result?.auth ?? []).map((entry) => authorizeEntry(entry, admin, validUntil, o.networkPassphrase)),
  );
  const tx = new TransactionBuilder(new Account(o.user, sequence), { fee: BASE_FEE, networkPassphrase: o.networkPassphrase })
    .addOperation(invoke(auth))
    .setTimeout(180)
    .build();
  return (await server.prepareTransaction(tx)).toXDR();
}
