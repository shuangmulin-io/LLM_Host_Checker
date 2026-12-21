import { HardwarePreset } from "../types";

export const HARDWARE_PRESETS: HardwarePreset[] = [
  {
    id: "gaming-rtx4090",
    name: "Gaming Rig (RTX 4090)",
    badge: "Enthusiast",
    description: "Intel i9-14900K, 64GB RAM, RTX 4090 (24GB VRAM)",
    specs: {
      os: "windows",
      cpu: "Intel Core i9-14900K (24 Cores / 32 Threads)",
      cpuClass: "enthusiast",
      cpuIsAppleSilicon: false,
      cpuCores: 24,
      ram: 64,
      gpu: "NVIDIA GeForce RTX 4090",
      vram: 24,
      gpuClass: "nvidia",
      gpus: [
        { name: "NVIDIA GeForce RTX 4090", vram: 24, gpuClass: "nvidia", isActive: true, isTarget: true, type: "discrete" },
        { name: "Intel UHD Graphics 770", vram: 1, gpuClass: "integrated", isActive: false, isTarget: false, type: "integrated" }
      ]
    }
  },
  {
    id: "macbook-m3max",
    name: "MacBook Pro M3 Max 64GB",
    badge: "Apple Silicon",
    description: "Apple M3 Max (16 Cores), 64GB Unified Memory",
    specs: {
      os: "macos",
      cpu: "Apple M3 Max (16 Cores)",
      cpuClass: "apple_silicon",
      cpuIsAppleSilicon: true,
      cpuCores: 16,
      ram: 64,
      gpu: "Apple M3 Max Unified GPU (40-Core)",
      vram: 48,
      gpuClass: "apple_unified",
      gpus: []
    }
  },
  {
    id: "budget-rtx4060",
    name: "Budget Creator Laptop",
    badge: "Mid-Range",
    description: "AMD Ryzen 7, 16GB RAM, RTX 4060 (8GB VRAM)",
    specs: {
      os: "windows",
      cpu: "AMD Ryzen 7 7840HS (8 Cores / 16 Threads)",
      cpuClass: "high",
      cpuIsAppleSilicon: false,
      cpuCores: 8,
      ram: 16,
      gpu: "NVIDIA GeForce RTX 4060 Laptop GPU",
      vram: 8,
      gpuClass: "nvidia",
      gpus: [
        { name: "NVIDIA GeForce RTX 4060 Laptop GPU", vram: 8, gpuClass: "nvidia", isActive: true, isTarget: true, type: "discrete" },
        { name: "AMD Radeon 780M Graphics", vram: 2, gpuClass: "integrated", isActive: false, isTarget: false, type: "integrated" }
      ]
    }
  },
  {
    id: "macbook-air-m2",
    name: "MacBook Air M2 16GB",
    badge: "Ultraportable",
    description: "Apple M2 (8 Cores), 16GB Unified Memory",
    specs: {
      os: "macos",
      cpu: "Apple M2 (8 Cores)",
      cpuClass: "apple_silicon",
      cpuIsAppleSilicon: true,
      cpuCores: 8,
      ram: 16,
      gpu: "Apple M2 Unified GPU (10-Core)",
      vram: 12,
      gpuClass: "apple_unified",
      gpus: []
    }
  },
  {
    id: "entry-laptop",
    name: "Budget Laptop 8GB",
    badge: "Entry",
    description: "Intel i5, 8GB RAM, Integrated Graphics",
    specs: {
      os: "windows",
      cpu: "Intel Core i5-1235U (10 Cores)",
      cpuClass: "medium",
      cpuIsAppleSilicon: false,
      cpuCores: 10,
      ram: 8,
      gpu: "Intel Iris Xe Graphics",
      vram: 4,
      gpuClass: "integrated",
      gpus: [
        { name: "Intel Iris Xe Graphics", vram: 4, gpuClass: "integrated", isActive: true, isTarget: true, type: "integrated" }
      ]
    }
  }
];
