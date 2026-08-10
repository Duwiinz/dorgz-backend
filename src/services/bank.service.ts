export interface Bank {
  name: string;
  code: string;
}

const banks: Bank[] = [
  {
    name: "Access Bank",
    code: "044",
  },
  {
    name: "First Bank",
    code: "011",
  },
  {
    name: "GTBank",
    code: "058",
  },
  {
    name: "Zenith Bank",
    code: "057",
  },
  {
    name: "UBA",
    code: "033",
  },
  {
    name: "Fidelity Bank",
    code: "070",
  },
  {
    name: "Union Bank",
    code: "032",
  },
  {
    name: "Sterling Bank",
    code: "232",
  },
  {
    name: "FCMB",
    code: "214",
  },
  {
    name: "Wema Bank",
    code: "035",
  },
  {
    name: "Moniepoint",
    code: "50515",
  },
  {
    name: "Kuda Bank",
    code: "50211",
  },
  {
    name: "PalmPay",
    code: "100033",
  },
  {
    name: "OPay",
    code: "999992",
  },
];

export const getBanks = (): Bank[] => {
  return banks.sort((a, b) => a.name.localeCompare(b.name));
};
