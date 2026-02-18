# D365 Entity Endpoints - Quick Start Guide

## What Was Created

Based on the email from Arsh, I've created **7 dedicated REST API endpoints** for accessing specific Dynamics 365 F&O entities.

## Endpoints Summary

| Endpoint | Entity | Purpose |
|----------|--------|---------|
| `GET /dynamics/entities/work-done/headers` | WDApprovedHeaders | Work Done headers |
| `GET /dynamics/entities/work-done/lines` | WDApprovedLines | Work Done line items |
| `GET /dynamics/entities/contract-value/project-contract-lines` | ProjectContractLines | Contract line items |
| `GET /dynamics/entities/contract-value/ti-contract-line-items` | TIContractLineItemsEntity | TI contract items |
| `GET /dynamics/entities/budget/project-budget-lines` | ProjBudgetLines | Budget lines |
| `GET /dynamics/entities/projects` | Projects | Project master data |
| `GET /dynamics/entities/employees` | Employees | Employee data |

## Quick Examples

### Get all active projects
```bash
GET /dynamics/entities/projects?$filter=Status eq 'Active'
```

### Get work done for a specific project
```bash
GET /dynamics/entities/work-done/headers?$filter=ProjectId eq 'PRJ-001'
```

### Get budget data with pagination
```bash
GET /dynamics/entities/budget/project-budget-lines?$top=50&$skip=0&$count=true
```

### Get employee by personnel number
```bash
GET /dynamics/entities/employees?$filter=PersonnelNumber eq 'EMP-001'
```

## Query Parameters Supported

- `$filter` - Filter results (e.g., `ProjectId eq 'PRJ-001'`)
- `$select` - Select specific fields (e.g., `ProjectId,ProjectName`)
- `$top` - Limit results (e.g., `50`)
- `$skip` - Skip records for pagination (e.g., `100`)
- `$orderby` - Sort results (e.g., `CreatedDate desc`)
- `$count` - Include total count (e.g., `true`)

## Testing the Endpoints

### Using Swagger UI
1. Start the application: `npm run start:dev`
2. Open: `http://localhost:3000/api`
3. Look for "Dynamics 365" tag
4. Try any endpoint with "Try it out"

### Using Postman/Insomnia
1. **Login** to get token:
   ```
   POST http://localhost:3000/auth/login
   Body: { "username": "...", "password": "..." }
   ```

2. **Use token** in entity requests:
   ```
   GET http://localhost:3000/dynamics/entities/projects
   Header: Authorization: Bearer <your-token>
   ```

## Dynamics Module (single module)

### Files
- `src/dynamics/dynamics.controller.ts` - All dynamics endpoints (entity-list, entities/*, :entityName)
- `src/dynamics/dynamics.service.ts` - All dynamics logic (generic + entity-specific)
- `src/dynamics/dto/dynamics-query.dto.ts` - OData query params
- `src/dynamics/dto/dynamics-response.dto.ts` - Response shape
- `src/dynamics/dynamics.module.ts` - Module wiring

### Documentation
- `docs/DYNAMICS-ENTITIES.md` - Complete API documentation
- `IMPLEMENTATION_SUMMARY.md` - Implementation details

## Important Notes

1. **Public (no auth)**: Dynamics endpoints are currently public; guards can be added later.
2. **OData Support**: All endpoints support standard OData query options
3. **Existing Endpoints**: The generic `/dynamics` endpoints are still available
4. **Entity Names**: Entity names match exactly as provided by Arsh

## Environment Setup

Make sure these are configured in `.env`:
```
D365_TENANT_ID=your-azure-tenant-id
D365_CLIENT_ID=your-azure-client-id
D365_CLIENT_SECRET=your-azure-client-secret
D365_BASE_URL=https://your-instance.operations.eu.dynamics.com
```

## Response Format

All endpoints return:
```json
{
  "context": "...",      // OData context
  "count": 100,          // Total count (if $count=true)
  "value": [             // Array of records
    { /* entity data */ }
  ]
}
```

## Next Steps

1. **Test the endpoints** using Swagger UI at `/api`
2. **Review relationships** with Arsh if needed (as mentioned in his email)
3. **Add entity-specific logic** if required based on business rules
4. **Configure permissions** if certain entities need role-based access

## Questions?

- Check Swagger docs at `/api` for interactive testing
- See `docs/DYNAMICS-ENTITIES.md` for detailed documentation
- Contact Arsh for entity relationship questions
- Review `IMPLEMENTATION_SUMMARY.md` for technical details

---

**Status**: ✅ Implementation Complete  
**Endpoints**: 7 entity endpoints created  
**Ready for**: Testing and integration
