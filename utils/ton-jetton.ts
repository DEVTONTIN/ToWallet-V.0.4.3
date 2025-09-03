import { beginCell, Address, toNano } from '@ton/core';

export function buildJettonTransferPayload(params: {
  jettonAmount: bigint;          // montant du jetton en unités (pas nanoTON)
  to: string;                    // adresse TON (owner) du destinataire (user-friendly)
  responseTo: string;            // adresse TON où envoyer la notif de réponse
  forwardTonAmount?: string;     // TON forwardé au destinataire (ex: '0.02')
  forwardText?: string | null;   // petit texte pour la notif (optionnel)
  queryId?: bigint;              // optionnel
}): string {
  const {
    jettonAmount,
    to,
    responseTo,
    forwardTonAmount = '0.02',
    forwardText = null,
    queryId = BigInt(Math.floor(Date.now() / 1000))
  } = params;

  // OP_TRANSFER = 0x0f8a7ea5 (32 bits)
  const OP_TRANSFER = 0x0f8a7ea5;

  const cell = beginCell()
    // Store operation code
    .storeUint(OP_TRANSFER, 32)
    // Store query ID
    .storeUint(queryId, 64)
    // Store jetton amount
    .storeCoins(jettonAmount)
    // Store destination address (owner)
    .storeAddress(Address.parse(to))
    // Store response destination address
    .storeAddress(Address.parse(responseTo))
    // Store custom payload (null for minimal implementation)
    .storeMaybeRef(null)
    // Store forward TON amount
    .storeCoins(toNano(forwardTonAmount))
    // Store forward payload as inline cell
    .storeBit(0) // Either bit (0 = inline, 1 = reference)
    .storeUint(0, 32); // Text comment opcode

  // Add forward text if provided
  if (forwardText !== null) {
    cell.storeStringTail(forwardText);
  }
  
  return cell.endCell().toBoc().toString('base64');
}

/*
// Exemple: 1.23 USDT (6 décimales) => 1_230_000 unités
const payload = buildJettonTransferPayload({
  jettonAmount: BigInt(1_230_000),
  to: 'EQ...DEST_OWNER',
  responseTo: 'EQ...SENDER_OWNER',
  forwardTonAmount: '0.015',
  forwardText: 'Thanks!'
});
// Ce payload est à placer dans messages[0].payload (sendTransaction)
// Rappel important: messages[0].address = **Jetton Wallet du sender**
// et messages[0].amount = toNano('0.05').toString() (frais en TON)
*/