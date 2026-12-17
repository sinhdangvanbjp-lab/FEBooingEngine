export let tenants: any;
export let tenantPayments: any;

async function loadJson(file: string) {
  const res = await fetch(`${import.meta.env.BASE_URL}${file}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Không tải được ${file}: ${res.status}`);
  return res.json();
}

export async function loadExternalJson() {
  [tenants, tenantPayments] = await Promise.all([
    loadJson("tenants.json"),
    loadJson("tenant-payments.json"),
  ]);
}
