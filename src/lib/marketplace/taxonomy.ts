export const MARKETPLACE_CATEGORIES = [
    { id: 'welding-eq', label: 'Welding Equipment', subs: [
            'MIG/MAG welding machines', 'TIG welding machines', 'Electrode welding equipment',
            'Spot welding', 'Stud welding', 'Plasma welding', 'Laser welding', 'Robotic welding',
            'Welding systems & equipment', 'Welding torches & accessories', 'Generators'
        ] },
    { id: 'cutting-eq', label: 'Cutting Equipment', subs: [
            'Plasma cutting', 'Laser cutting', 'Oxy-fuel cutting', 'Flame cutting',
            'Waterjet cutting', 'CNC cutting systems', 'Pipe cutting systems', 'Cutting torches & consumables'
        ] },
    { id: 'consumables', label: 'Consumables & Accessories', subs: [
            'Welding wire', 'Welding electrodes', 'TIG rods', 'Filler metals',
            'Brazing & soldering materials', 'Contact tips', 'Gas nozzles', 'Wear parts', 'Abrasives'
        ] },
    { id: 'automation', label: 'Automation & Robotics', subs: [
            'Welding Robots & Cells', 'Welding Cobots', 'Positioners', 'Rotary tables',
            'Automation systems', 'CNC systems', 'Programming & simulation software', 'Sensors & vision systems'
        ] },
    { id: 'safety', label: 'Safety', subs: [
            'Welding helmets', 'Protective clothing', 'Welding gloves', 'Respiratory protection',
            'Extraction systems', 'Workplace protection', 'Noise protection'
        ] },
    { id: 'gases', label: 'Industrial Gases & Supply', subs: [
            'Shielding gases', 'Industrial gases', 'Gas cylinders', 'Gas supply systems',
            'Pressure regulators', 'Hoses & gas fittings'
        ] },
    { id: 'workshop', label: 'Workshop Equipment', subs: [
            'Welding fume extraction', 'Welding tables', 'Clamping systems', 'Positioners',
            'Fixtures', 'Inspection & measurement equipment', 'Workshop tools'
        ] },
    { id: 'services', label: 'Services', subs: [
            'Welding', 'Cutting', 'CNC machining', 'Fabrication & fixture construction',
            'Repair welding', 'Machine repair', 'Maintenance & service',
            'Weld inspection & testing', 'Engineering & design',
            'Training & welding courses', 'Certification-related services', 'Industrial consulting'
        ] },
] as const;
export const MARKETPLACE_FILTERS: Record<string, {
    key: string;
    label: string;
    items: string[];
}[]> = {
    'MIG/MAG welding machines': [
        { key: 'process', label: 'Welding process', items: ['MIG', 'MAG', 'MIG/MAG', 'MIG/MAG + MMA', 'Multi-process'] },
        { key: 'current', label: 'Welding current', items: ['≤ 160 A', '161–200 A', '201–250 A', '251–300 A', '>300 A'] },
        { key: 'technology', label: 'Technology', items: ['Inverter', 'Synergic', 'Pulse', 'Double Pulse'] },
        { key: 'power', label: 'Power supply', items: ['0 V - 100', '100 V - 200', '230/400 V'] },
        { key: 'material', label: 'Material', items: ['Steel', 'Stainless steel', 'Aluminium'] },
        { key: 'application', label: 'Application', items: ['Hobby / DIY', 'Workshop', 'Automotive', 'Metal fabrication', 'Professional / industrial'] },
        { key: 'dutycycle', label: 'Duty cycle', items: ['Light', 'Medium', 'Heavy'] }
    ]
};
