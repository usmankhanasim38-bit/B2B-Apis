import * as ExcelJS from 'exceljs';
import { Logger } from '@nestjs/common';

const logger = new Logger('ExcelParser');

export interface ParsedActivity {
  activityNumber?: string; // Price Code for main, Code* for sub
  name: string; // Trade Description for main, Description* for sub
  description?: string; // Bill Description for main, additional details for sub
  unit?: string;
  quantity?: number; // Bill Quantity for main, Production for sub
  outlineLevel: number; // 1 for main, 2 for sub
  displaySequence: number;
  parentActivityNumber?: string; // Price Code of parent for sub-activities
  BOQunitRate?: number; // Rate (main activities only)
  BOQamount?: number; // Amount for main, Net amount for sub
  BOQbudgetamount?: number;
  status?: string;
  type?: string; // Type column for sub-activities
  resource?: string; // Resource column for reference
}

export interface ExcelParserResult {
  activities: ParsedActivity[];
  totalRows: number;
  parsedRows: number;
  errors: string[];
}

/**
 * Parse Excel file buffer and extract project activities
 * Expected Excel format (from screenshot):
 * Main Activities (when Column A has value):
 *   - Column A: Page/Item (e.g., "2/A", "2/B")
 *   - Column B: Trade Description
 *   - Column C: Price Code
 *   - Column D: Bill Description
 *   - Column E: Unit
 *   - Column F: Bill Quantity
 *   - Column G: Rate
 *   - Column H: Amount
 *
 * Sub-activities (when Column I has value but Column A is empty):
 *   - Column I: Type (e.g., "9", "5", "M")
 *   - Column J: Code*
 *   - Column K: Resource
 *   - Column L: Description*
 *   - Column M: Unit
 *   - Column N: Production
 *   - Column O: Bill Net usage*
 *   - Column P: Bill Net amount*
 */
export async function parseExcelActivities(
  fileBuffer: Buffer,
): Promise<ExcelParserResult> {
  const workbook = new ExcelJS.Workbook();
  const activities: ParsedActivity[] = [];
  const errors: string[] = [];
  let totalRows = 0;
  let parsedRows = 0;
  let currentMainActivity: string | null = null; // Track current parent activity

  try {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    await workbook.xlsx.load(fileBuffer as any);
    const worksheet = workbook.worksheets[0]; // Use first sheet

    if (!worksheet) {
      throw new Error('No worksheet found in Excel file');
    }

    logger.log(`Parsing Excel file with ${worksheet.rowCount} rows`);

    // Helper function to get cell value safely
    const getCellValue = (row: any, cellNum: number): string => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call
      const val = row.getCell(cellNum).value;
      return val && typeof val !== 'object' ? String(val).trim() : '';
    };

    // Helper function to parse numeric value
    const parseNumeric = (value: string): number | undefined => {
      if (!value) return undefined;
      // Remove commas and parse
      const cleaned = value.replace(/,/g, '');
      const parsed = Number(cleaned);
      return isNaN(parsed) ? undefined : parsed;
    };

    let dataStarted = false; // Flag to detect when actual data begins
    let emptyRowCount = 0; // Track consecutive empty rows
    const MAX_EMPTY_ROWS = 5; // Stop after 5 consecutive empty rows

    // Helper to check if row is a header row
    const isHeaderRow = (
      priceCode: string,
      billDesc: string,
      unit: string,
    ): boolean => {
      const headerKeywords = [
        'price',
        'code',
        'description',
        'unit',
        'quantity',
        'rate',
        'amount',
      ];
      const lowerPrice = priceCode.toLowerCase();
      const lowerDesc = billDesc.toLowerCase();
      const lowerUnit = unit.toLowerCase();

      // Check if values match common header names
      return headerKeywords.some(
        (keyword) =>
          lowerPrice === keyword ||
          lowerDesc === keyword ||
          lowerUnit === keyword,
      );
    };

    // Parse rows
    worksheet.eachRow((row, rowNumber) => {
      totalRows++;

      try {
        const pageItem = getCellValue(row, 1); // Column A
        const mainActivityName = getCellValue(row, 2); // Column B - Trade Description (for reference)
        const priceCode = getCellValue(row, 3); // Column C
        const billDescription = getCellValue(row, 4); // Column D
        const unit = getCellValue(row, 5); // Column E
        const typeValue = getCellValue(row, 9); // Column I
        const subCode = getCellValue(row, 10); // Column J - for sub-activities
        const subDescription = getCellValue(row, 12); // Column L - for sub-activities

        // Check if row is empty (no data in ANY key columns including sub-activity columns)
        const isEmptyRow =
          !pageItem &&
          !priceCode &&
          !billDescription &&
          !typeValue &&
          !subCode &&
          !subDescription;

        if (isEmptyRow) {
          emptyRowCount++;
          // Stop parsing after consecutive empty rows
          if (dataStarted && emptyRowCount >= MAX_EMPTY_ROWS) {
            logger.log(
              `Data section ended at row ${rowNumber} (empty rows detected)`,
            );
            return; // Stop processing
          }
          return; // Skip empty row
        } else {
          emptyRowCount = 0; // Reset counter when we find data
        }

        // Skip header rows
        if (isHeaderRow(priceCode, billDescription, unit)) {
          logger.log(`Skipping header row ${rowNumber}`);
          return;
        }

        // Detect data start: when we see Page/Item pattern with valid Price Code
        if (!dataStarted && pageItem && priceCode) {
          // Validate Page/Item pattern (should contain "/" like "2/A", "2/B")
          // AND Price Code should be alphanumeric (like H00008, H00010, etc.)
          if (
            pageItem.includes('/') &&
            /^[A-Z0-9]+$/i.test(priceCode.replace(/\s/g, ''))
          ) {
            dataStarted = true;
            logger.log(
              `Data section detected starting at row ${rowNumber} (${pageItem} - ${priceCode})`,
            );
          }
        }

        // Skip rows before data section starts
        if (!dataStarted) {
          return;
        }

        // Skip summary/total rows (common patterns)
        const lowerDesc = billDescription.toLowerCase();
        if (
          lowerDesc.includes('total') ||
          lowerDesc.includes('subtotal') ||
          lowerDesc.includes('summary') ||
          lowerDesc.includes('grand total')
        ) {
          logger.log(`Skipping summary row ${rowNumber}: ${billDescription}`);
          return;
        }

        // Skip instruction/notes rows (very long descriptions without numeric data)
        if (billDescription.length > 200 && !priceCode.match(/^[A-Z0-9]+$/i)) {
          logger.log(
            `Skipping instruction row ${rowNumber} (long description)`,
          );
          return;
        }

        // MAIN ACTIVITY: Has Page/Item in Column A (Column A filled with pattern)
        // Validate: must have "/" pattern AND alphanumeric Price Code
        if (
          pageItem &&
          pageItem.includes('/') &&
          priceCode &&
          /^[A-Z0-9]+$/i.test(priceCode.replace(/\s/g, ''))
        ) {
          const unit = getCellValue(row, 5); // Column E
          const billQuantity = getCellValue(row, 6); // Column F
          const rate = getCellValue(row, 7); // Column G
          const amount = getCellValue(row, 8); // Column H

          // Use Price Code as activityNumber (per user's mapping)
          const mainActivityNumber = priceCode || pageItem;

          // Update current main activity tracker
          currentMainActivity = mainActivityNumber;

          const activity: ParsedActivity = {
            activityNumber: mainActivityNumber, // Price Code
            name: mainActivityName || 'Unnamed Activity', // Trade Description
            description: billDescription, // Bill Description
            unit: unit || undefined,
            quantity: parseNumeric(billQuantity), // Bill Quantity
            outlineLevel: 1, // Main activity
            displaySequence: parsedRows,
            parentActivityNumber: undefined,
            BOQunitRate: parseNumeric(rate), // Rate
            BOQamount: parseNumeric(amount), // Amount
          };

          activities.push(activity);
          parsedRows++;
        }

        // SUB-ACTIVITY: Has Type in Column I (can be in same row as main activity OR separate row)
        if (typeValue && currentMainActivity) {
          const code = getCellValue(row, 10); // Column J - Code*
          //const resource = getCellValue(row, 11); // Column K - Resource
          const description = getCellValue(row, 11); // Column L - Description*
          const unit = getCellValue(row, 12); // Column M - Unit
          const netUsage = getCellValue(row, 14); // Column O - Net usage
          const netAmount = getCellValue(row, 15); // Column P - Net amount

          // Less strict validation: just need Type value and at least one field
          // (code, description, or resource)
          if (code || description) {
            const activity: ParsedActivity = {
              activityNumber:
                code || `${currentMainActivity}-${typeValue}-${rowNumber}`, // Use row number as fallback
              name: description, // Description* or Resource
              type: typeValue, // Type
              unit: unit || undefined,
              quantity: parseNumeric(netUsage), // Production
              outlineLevel: 2, // Sub-activity
              displaySequence: parsedRows,
              parentActivityNumber: currentMainActivity, // Link to parent
              BOQunitRate:
                (parseNumeric(netAmount) || 0) / (parseNumeric(netUsage) || 1),
              BOQamount: parseNumeric(netAmount), // Net amount
            };

            activities.push(activity);
            parsedRows++;

            logger.log(
              `Parsed sub-activity: ${activity.activityNumber} - ${activity.name.substring(0, 50)}... (parent: ${currentMainActivity})`,
            );
          } else {
            logger.warn(
              `Row ${rowNumber}: Sub-activity type "${typeValue}" found but missing data (code/desc/resource)`,
            );
          }
        }
      } catch (error) {
        errors.push(
          `Row ${rowNumber}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    });

    logger.log(
      `Successfully parsed ${parsedRows} activities from ${totalRows} rows (Main + Sub activities)`,
    );

    return {
      activities,
      totalRows,
      parsedRows,
      errors,
    };
  } catch (error) {
    logger.error('Failed to parse Excel file:', error);
    throw new Error(
      `Excel parsing failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
