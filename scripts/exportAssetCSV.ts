import { storage } from "../server/storage";
import { promises as fs } from "fs";
import path from "path";

// Convert an asset to a CSV row
function assetToCSVRow(asset: any): string {
  const product = asset.product || {};
  return [
    asset.id,
    asset.identificationNumber,
    asset.status,
    asset.location,
    asset.purchaseDate,
    asset.statusChangeDate,
    asset.assignedToId,
    asset.assignedAt,
    product.name,
    product.brand,
    product.model,
    product.category,
    product.description,
  ]
    .map((val) => `"${val ?? ""}"`) // Wrap in quotes & handle nulls
    .join(",");
}

export async function exportDataToCSV(): Promise<string> {
  const assets = await storage.getAllAssets({ limit: 1000, offset: 0 });
  const headers = [
    "Asset ID",
    "Identification Number",
    "Status",
    "Location",
    "Purchase Date",
    "Status Change Date",
    "Product Name",
    "Brand",
    "Model",
    "Category",
    "Description",
  ].join(",");

  const rows = assets.map(assetToCSVRow);
  const csv = [headers, ...rows].join("\n");

  // Save to /export folder
//   const date = new Date().toISOString().split("T")[0];
//   const filePath = path.join(__dirname, `../export/backup-${date}.csv`);
//   await fs.mkdir(path.dirname(filePath), { recursive: true });
//   await fs.writeFile(filePath, csv, "utf8");

//   console.log(`✅ CSV exported to ${filePath}`);
  return csv;
}
