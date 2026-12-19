/**
 * SRK Modular Furniture Co. - Machinery Skills Assessment (tick-box Google Form)
 * Run createSkillsForm() once. The form links appear in the log (View > Logs / Execution log).
 */
function createSkillsForm() {
  var form = FormApp.create('SRK Modular Furniture Co. - Machinery Skills Assessment');
  form.setDescription(
    'Please tick (✓) ONLY what you have personally done with your own hands.\n' +
    'If you do not know a machine or a skill, leave it BLANK.\n\n' +
    'Operate = you can run the machine on your own.\n' +
    'Maintain = you can do cleaning, lubrication, routine checks and basic servicing.\n' +
    'Repair = you can fix mechanical or electrical faults on your own.'
  );
  form.setConfirmationMessage('Thank you. Your response has been recorded.');
  form.setCollectEmail(false);

  var columns = ['Operate', 'Maintain', 'Repair'];

  // ---- Candidate details ----
  form.addSectionHeaderItem().setTitle('Your Details');
  form.addTextItem().setTitle('Candidate Name').setRequired(true);
  form.addTextItem().setTitle('Mobile Number').setRequired(true);
  form.addTextItem().setTitle('Current / Last Company');
  form.addTextItem().setTitle('Total Experience (years)');

  // ---- A. Woodworking ----
  form.addPageBreakItem()
      .setTitle('A. Woodworking & Panel Processing')
      .setHelpText('Tick the boxes for what you can do. Leave blank what you cannot.');
  form.addCheckboxGridItem()
      .setTitle('Woodworking machines')
      .setRows([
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
        'Other Handheld Woodworking Machines'
      ])
      .setColumns(columns);

  // ---- B. Metalworking ----
  form.addPageBreakItem()
      .setTitle('B. Metalworking & Fabrication')
      .setHelpText('Tick the boxes for what you can do. Leave blank what you cannot.');
  form.addCheckboxGridItem()
      .setTitle('Metalworking machines')
      .setRows([
        'Metal Lathe Machine',
        'CNC Metal Cutting Machine',
        'NC Cutting Machine',
        'CNC Bending Machine',
        'Deep Drawing Machine',
        'MIG Welding Machine',
        'TIG Welding Machine',
        'Laser Welding Machine',
        'Pipe Bending Machine - Basic',
        'NC Pipe Bending Machine'
      ])
      .setColumns(columns);

  // ---- C. Finishing ----
  form.addPageBreakItem()
      .setTitle('C. Finishing & Other Machinery')
      .setHelpText('Tick the boxes for what you can do. Leave blank what you cannot.');
  form.addCheckboxGridItem()
      .setTitle('Finishing machines')
      .setRows([
        'Powder Coating Plant',
        'Paint Plant',
        'Spray Painting Equipment',
        'Thermoforming Machine'
      ])
      .setColumns(columns);

  // ---- Additional technical information ----
  form.addPageBreakItem().setTitle('Additional Technical Information');
  form.addCheckboxItem()
      .setTitle('Which CNC control systems / software have you worked on?')
      .setChoiceValues(['Homag', 'Biesse', 'WoodWOP', 'Felder', 'Other (write below)']);
  form.addTextItem().setTitle('Other CNC software (if any)');
  form.addMultipleChoiceItem()
      .setTitle('Can you read engineering drawings, cutting lists, BOQs and production plans?')
      .setChoiceValues(['Yes', 'No']);
  form.addMultipleChoiceItem()
      .setTitle('Have you supervised machine operators or a production team?')
      .setChoiceValues(['Yes', 'No']);
  form.addTextItem().setTitle('If yes, team size and your role');
  form.addCheckboxItem()
      .setTitle('Have you managed any of these?')
      .setChoiceValues(['Preventive maintenance schedules', 'Breakdown records']);
  form.addParagraphTextItem().setTitle('Any other machines you can operate, maintain or repair?');
  form.addParagraphTextItem()
      .setTitle('Which three machines are you strongest in? What work can you complete independently on each?');

  // ---- Declaration ----
  form.addPageBreakItem().setTitle('Candidate Declaration');
  form.addCheckboxItem()
      .setTitle('Declaration')
      .setHelpText('I understand that my skills may be verified through a practical machine test.')
      .setChoiceValues(['I confirm that the information provided is true and reflects my practical experience.'])
      .setRequired(true);

  Logger.log('SEND THIS LINK TO THE CARPENTER: ' + form.getPublishedUrl());
  Logger.log('EDIT LINK (for you): ' + form.getEditUrl());
}
