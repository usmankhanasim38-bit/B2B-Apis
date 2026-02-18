# Dynamics 365 F&O Entity Endpoints

This document describes the dedicated endpoints created for accessing specific Dynamics 365 Finance & Operations entities.

## Overview

These endpoints provide easy access to the key D365 F&O entities used by the system:

- **Work Done**: WDApprovedHeaders, WDApprovedLines
- **Contract Value**: ProjectContractLines, TIContractLineItemsEntity
- **Budget**: ProjBudgetLines
- **Projects**: Projects
- **Employees**: Employees

## Base URL

All entity endpoints are under: `/dynamics/entities`

## Authentication

All endpoints require authentication. Include the JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Query Parameters

All endpoints support OData query parameters:

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `$filter` | string | Filter results using OData filter expressions | `ProjectId eq 'PRJ-001'` |
| `$select` | string | Comma-separated list of fields to return | `ProjectId,ProjectName,Status` |
| `$top` | number | Maximum number of records to return (1-10000) | `100` |
| `$skip` | number | Number of records to skip (for pagination) | `50` |
| `$orderby` | string | Sort expression | `CreatedDate desc` |
| `$count` | boolean | Include total count in response | `true` |

## Endpoints

### Work Done

#### Get Work Done Approved Headers
```
GET /dynamics/entities/work-done/headers
```

**Entity**: `WDApprovedHeaders`

**Example Request**:
```bash
curl -X GET "http://localhost:3000/dynamics/entities/work-done/headers?$filter=ProjectId eq 'PRJ-001'&$top=50" \
  -H "Authorization: Bearer <token>"
```

**Example Response**:
```json
{
  "context": "https://.../$metadata#WDApprovedHeaders",
  "count": 10,
  "value": [
    {
      "ProjectId": "PRJ-001",
      "HeaderId": "WD-123",
      "ApprovalDate": "2026-02-01T00:00:00Z",
      ...
    }
  ]
}
```

#### Get Work Done Approved Lines
```
GET /dynamics/entities/work-done/lines
```

**Entity**: `WDApprovedLines`

**Example Request**:
```bash
curl -X GET "http://localhost:3000/dynamics/entities/work-done/lines?$filter=HeaderId eq 'WD-123'&$orderby=LineNumber" \
  -H "Authorization: Bearer <token>"
```

### Contract Value

#### Get Project Contract Lines
```
GET /dynamics/entities/contract-value/project-contract-lines
```

**Entity**: `ProjectContractLines`

**Example Request**:
```bash
curl -X GET "http://localhost:3000/dynamics/entities/contract-value/project-contract-lines?$filter=ProjectId eq 'PRJ-001'" \
  -H "Authorization: Bearer <token>"
```

#### Get TI Contract Line Items
```
GET /dynamics/entities/contract-value/ti-contract-line-items
```

**Entity**: `TIContractLineItemsEntity`

**Example Request**:
```bash
curl -X GET "http://localhost:3000/dynamics/entities/contract-value/ti-contract-line-items?$top=100" \
  -H "Authorization: Bearer <token>"
```

### Budget

#### Get Project Budget Lines
```
GET /dynamics/entities/budget/project-budget-lines
```

**Entity**: `ProjBudgetLines`

**Example Request**:
```bash
curl -X GET "http://localhost:3000/dynamics/entities/budget/project-budget-lines?$filter=ProjectId eq 'PRJ-001'&$select=ProjectId,BudgetAmount,ActualAmount" \
  -H "Authorization: Bearer <token>"
```

### Projects

#### Get Projects
```
GET /dynamics/entities/projects
```

**Entity**: `Projects`

**Example Request**:
```bash
curl -X GET "http://localhost:3000/dynamics/entities/projects?$filter=Status eq 'Active'&$orderby=ProjectName" \
  -H "Authorization: Bearer <token>"
```

### Employees

#### Get Employees
```
GET /dynamics/entities/employees
```

**Entity**: `Employees`

**Example Request**:
```bash
curl -X GET "http://localhost:3000/dynamics/entities/employees?$filter=PersonnelNumber eq 'EMP-001'" \
  -H "Authorization: Bearer <token>"
```

**Example Response**:
```json
{
  "context": "https://.../$metadata#Employees",
  "count": 1,
  "value": [
    {
      "PersonnelNumber": "EMP-001",
      "FirstName": "John",
      "LastName": "Doe",
      "Email": "john.doe@example.com",
      ...
    }
  ]
}
```

## OData Filter Examples

### Common Filter Patterns

**Exact match**:
```
$filter=ProjectId eq 'PRJ-001'
```

**Greater than/Less than**:
```
$filter=BudgetAmount gt 10000
$filter=CreatedDate ge 2026-01-01T00:00:00Z
```

**Contains (substring)**:
```
$filter=contains(ProjectName, 'Infrastructure')
```

**Multiple conditions (AND)**:
```
$filter=Status eq 'Active' and ProjectId eq 'PRJ-001'
```

**Multiple conditions (OR)**:
```
$filter=Status eq 'Active' or Status eq 'Pending'
```

**In operator**:
```
$filter=ProjectId in ('PRJ-001', 'PRJ-002', 'PRJ-003')
```

## Pagination Example

To implement pagination:

**Page 1** (records 1-50):
```
GET /dynamics/entities/projects?$top=50&$skip=0&$count=true
```

**Page 2** (records 51-100):
```
GET /dynamics/entities/projects?$top=50&$skip=50&$count=true
```

**Page 3** (records 101-150):
```
GET /dynamics/entities/projects?$top=50&$skip=100&$count=true
```

The `$count=true` parameter includes the total count in the response, which helps calculate the total number of pages.

## Response Structure

All entity endpoints return responses in the following format:

```json
{
  "context": "string",     // OData context URL
  "count": number,          // Total count (when $count=true)
  "value": [                // Array of entity records
    {
      // Entity-specific fields
    }
  ]
}
```

## Error Handling

### 400 Bad Request
Invalid query parameters or OData syntax

### 401 Unauthorized
Missing or invalid authentication token

### 404 Not Found
Entity or record not found

### 500 Internal Server Error
Server error or D365 connection issue

## Swagger Documentation

Interactive API documentation is available at:
```
http://localhost:3000/api
```

Navigate to the "D365 Entities" section to see all available endpoints and try them out.

## Additional Resources

- [OData Query Options](https://www.odata.org/documentation/)
- [D365 F&O Data Entities](https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/dev-itpro/data-entities/data-entities)

## Support

For questions or issues with these endpoints:
1. Check the Swagger documentation at `/api`
2. Review the generic Dynamics 365 endpoints at `/dynamics` for debugging
3. Contact the development team or Arsh for entity-specific questions
