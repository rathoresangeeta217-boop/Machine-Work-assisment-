export type CapabilityColumn = 'Operate' | 'Maintain' | 'Repair';

export type MachineSectionId = 'woodworking' | 'metalworking' | 'finishing';

export type ApplicationStatus =
  | 'new'
  | 'shortlisted'
  | 'trial_scheduled'
  | 'hired'
  | 'archived';

export interface MachineDefinition {
  id: string;
  name: string;
  section: MachineSectionId;
}

export const CAPABILITY_COLUMNS: CapabilityColumn[] = [
  'Operate',
  'Maintain',
  'Repair',
];

export const CAPABILITY_LEGEND: { key: CapabilityColumn; description: string }[] = [
  { key: 'Operate', description: 'You can run the machine on your own.' },
  {
    key: 'Maintain',
    description:
      'You can do cleaning, lubrication, routine checks and basic servicing.',
  },
  {
    key: 'Repair',
    description: 'You can fix mechanical or electrical faults on your own.',
  },
];

export const WOODWORKING_MACHINES: string[] = [
  'Panel Saw - Felder',
  'Panel Saw - Biesse',
  'Edge Bander - Felder',
  'Edge Bander - Biesse',
  'Three-Head Multi-Boring Machine',
  'Moulder Machine - Felder',
  'CNC Drilling Machine - Homag BHX',
  'Multi-Boring Machine - Homag',
  'CNC Machine - Homag',
  'J Modular CNC Machine',
  'CNC Router Machine',
  'Hot Press - Vedak',
  'Manual Post-Forming Machine',
  'Through-Feed Post-Forming Machine',
  'Fine Sander - 4 ft',
  'Finger-Jointing Machine',
  'Surface Planer / Surface Jointer',
  'Thickness Planer / Thicknesser',
  'Woodworking Lathe Machine',
  'Other Handheld Woodworking Machines',
];

export const METALWORKING_MACHINES: string[] = [
  'Metal Lathe Machine',
  'CNC Metal Cutting Machine',
  'NC Cutting Machine',
  'CNC Bending Machine',
  'Deep Drawing Machine',
  'MIG Welding Machine',
  'TIG Welding Machine',
  'Laser Welding Machine',
  'Pipe Bending Machine - Basic',
  'NC Pipe Bending Machine',
];

export const FINISHING_MACHINES: string[] = [
  'Powder Coating Plant',
  'Paint Plant',
  'Spray Painting Equipment',
  'Thermoforming Machine',
];

export const ALL_MACHINES: MachineDefinition[] = [
  ...WOODWORKING_MACHINES.map((name, i) => ({
    id: `ww_${i}`,
    name,
    section: 'woodworking' as const,
  })),
  ...METALWORKING_MACHINES.map((name, i) => ({
    id: `mw_${i}`,
    name,
    section: 'metalworking' as const,
  })),
  ...FINISHING_MACHINES.map((name, i) => ({
    id: `fn_${i}`,
    name,
    section: 'finishing' as const,
  })),
];

export const CNC_SOFTWARE_OPTIONS: string[] = [
  'Homag',
  'Biesse',
  'WoodWOP',
  'Felder',
  'Other (write below)',
];

export const MAINTENANCE_MANAGEMENT_OPTIONS: string[] = [
  'Preventive maintenance schedules',
  'Breakdown records',
];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  new: 'New Submission',
  shortlisted: 'Shortlisted',
  trial_scheduled: 'Trial Scheduled',
  hired: 'Hired',
  archived: 'Archived',
};
