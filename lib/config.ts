// Single source of truth for CloudWise system parameters and ABES Cloud rate card.
// Keep all Problem 2 Page 1 constants here so they are easy to inspect and update during viva.

export const SYSTEM_PARAMETERS = {
  problemNumber: 2,
  targetUtilisation: 0.7, // 70% per instance
  minInstances: 1, // Minimum 1 instance at every hour
  scaleUpDelayHours: 1, // New instance serves traffic only from the next hour
  hoursPerDay: 24,
  daysPerMonth: 30,
  hoursPerMonth: 720, // 30 * 24
  onPremAmortizationMonths: 36,
};

export interface VmSizeConfig {
  id: "small" | "medium" | "large";
  label: string;
  vcpu: number;
  ramGb: number;
  pricePerHour: number; // INR
  capacityReqPerSec: number;
}

export const RATE_CARD = {
  iaasVms: {
    small: {
      id: "small",
      label: "IaaS VM Small (2 vCPU, 4 GB)",
      vcpu: 2,
      ramGb: 4,
      pricePerHour: 4,
      capacityReqPerSec: 100,
    },
    medium: {
      id: "medium",
      label: "IaaS VM Medium (4 vCPU, 8 GB)",
      vcpu: 4,
      ramGb: 8,
      pricePerHour: 8,
      capacityReqPerSec: 200,
    },
    large: {
      id: "large",
      label: "IaaS VM Large (8 vCPU, 16 GB)",
      vcpu: 8,
      ramGb: 16,
      pricePerHour: 16,
      capacityReqPerSec: 400,
    },
  } satisfies Record<"small" | "medium" | "large", VmSizeConfig>,

  reservedDiscount: 0.4, // 40% off on-demand, charged for all 720 hours/month

  paas: {
    label: "PaaS App Instance",
    pricePerHour: 6, // INR per hour
    capacityReqPerSec: 150,
  },

  saas: {
    label: "SaaS Subscription",
    pricePerUserPerMonth: 150, // INR per user per month
  },

  onPremise: {
    label: "On-Premise Server (= VM Large)",
    oneTimeCost: 240000, // ₹2,40,000 over 36 months
    monthlyPowerAndUpkeep: 3000, // ₹3,000 / month
    capacityReqPerSec: 400,
  },

  storagePerGbMonth: 2, // ₹2 per GB-month
  dataTransferOutPerGb: 5, // ₹5 per GB
};

export interface TrafficTemplate {
  id: string;
  name: string;
  description: string;
  users: number;
  storageGb: number;
  dataOutGb: number;
  osControlNeeded: boolean;
  dataOnCampus: boolean;
  trafficCurve: number[]; // 24 hourly values (req/s)
}

export const TRAFFIC_TEMPLATES: TrafficTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    description: "Daytime spikes during classes and attendance hours, quiet overnight.",
    users: 800,
    storageGb: 250,
    dataOutGb: 120,
    osControlNeeded: false,
    dataOnCampus: true,
    trafficCurve: [
      15, 10, 8, 8, 12, 25, 60, 140, 320, 480, 520, 460,
      380, 410, 510, 490, 340, 210, 150, 120, 90, 65, 40, 22,
    ],
  },
  {
    id: "food-delivery",
    name: "Food Delivery Startup",
    description: "Sharp lunch (12–2 PM) and dinner (7–10 PM) peaks.",
    users: 350,
    storageGb: 150,
    dataOutGb: 220,
    osControlNeeded: false,
    dataOnCampus: false,
    trafficCurve: [
      40, 20, 12, 10, 15, 25, 45, 80, 110, 130, 190, 420,
      580, 460, 210, 140, 160, 280, 490, 640, 590, 380, 180, 90,
    ],
  },
  {
    id: "dev-lab",
    name: "Custom OS Dev Sandbox",
    description: "Requires root/OS-level control with moderate steady traffic.",
    users: 120,
    storageGb: 500,
    dataOutGb: 80,
    osControlNeeded: true,
    dataOnCampus: false,
    trafficCurve: [
      80, 75, 70, 70, 75, 85, 110, 140, 180, 220, 240, 230,
      200, 210, 235, 245, 220, 190, 170, 150, 130, 110, 95, 85,
    ],
  },
];
