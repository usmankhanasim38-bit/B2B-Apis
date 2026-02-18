# Entity Endpoints Testing Checklist

Use this checklist to verify that all D365 entity endpoints are working correctly.

## Prerequisites
- [ ] Application is running (`npm run start:dev`)
- [ ] D365 environment variables are configured in `.env`
- [ ] Valid user credentials available for authentication

## 1. Authentication

- [ ] **Get Access Token**
  ```bash
  POST /auth/login
  Body: { "username": "your-username", "password": "your-password" }
  ```
  - [ ] Status: 200 OK
  - [ ] Response includes `accessToken`
  - [ ] Save token for subsequent requests

## 2. Work Done Endpoints

### 2.1 Work Done Headers
- [ ] **Basic Request**
  ```
  GET /dynamics/entities/work-done/headers
  Authorization: Bearer <token>
  ```
  - [ ] Status: 200 OK
  - [ ] Response has `value` array
  - [ ] Records have expected fields

- [ ] **With Filter**
  ```
  GET /dynamics/entities/work-done/headers?$filter=ProjectId eq 'PRJ-001'
  ```
  - [ ] Filtered results returned
  
- [ ] **With Pagination**
  ```
  GET /dynamics/entities/work-done/headers?$top=10&$skip=0&$count=true
  ```
  - [ ] Returns max 10 records
  - [ ] Response includes `count` field

### 2.2 Work Done Lines
- [ ] **Basic Request**
  ```
  GET /dynamics/entities/work-done/lines
  Authorization: Bearer <token>
  ```
  - [ ] Status: 200 OK
  - [ ] Response has `value` array

- [ ] **With Filter**
  ```
  GET /dynamics/entities/work-done/lines?$filter=HeaderId eq 'WD-123'
  ```
  - [ ] Filtered results returned

## 3. Contract Value Endpoints

### 3.1 Project Contract Lines
- [ ] **Basic Request**
  ```
  GET /dynamics/entities/contract-value/project-contract-lines
  Authorization: Bearer <token>
  ```
  - [ ] Status: 200 OK
  - [ ] Response has `value` array

- [ ] **With Select**
  ```
  GET /dynamics/entities/contract-value/project-contract-lines?$select=ProjectId,ContractLineId,Amount
  ```
  - [ ] Only selected fields returned

### 3.2 TI Contract Line Items
- [ ] **Basic Request**
  ```
  GET /dynamics/entities/contract-value/ti-contract-line-items
  Authorization: Bearer <token>
  ```
  - [ ] Status: 200 OK
  - [ ] Response has `value` array

## 4. Budget Endpoint

- [ ] **Basic Request**
  ```
  GET /dynamics/entities/budget/project-budget-lines
  Authorization: Bearer <token>
  ```
  - [ ] Status: 200 OK
  - [ ] Response has `value` array

- [ ] **With Filter and Select**
  ```
  GET /dynamics/entities/budget/project-budget-lines?$filter=ProjectId eq 'PRJ-001'&$select=ProjectId,BudgetAmount,ActualAmount
  ```
  - [ ] Filtered and selected fields returned

- [ ] **With Order By**
  ```
  GET /dynamics/entities/budget/project-budget-lines?$orderby=BudgetAmount desc
  ```
  - [ ] Results sorted correctly

## 5. Projects Endpoint

- [ ] **Basic Request**
  ```
  GET /dynamics/entities/projects
  Authorization: Bearer <token>
  ```
  - [ ] Status: 200 OK
  - [ ] Response has `value` array
  - [ ] Project records returned

- [ ] **Active Projects Only**
  ```
  GET /dynamics/entities/projects?$filter=Status eq 'Active'
  ```
  - [ ] Only active projects returned

- [ ] **Sorted by Name**
  ```
  GET /dynamics/entities/projects?$orderby=ProjectName asc
  ```
  - [ ] Projects sorted alphabetically

- [ ] **Paginated Results**
  ```
  GET /dynamics/entities/projects?$top=20&$skip=0&$count=true
  ```
  - [ ] Max 20 projects returned
  - [ ] Total count included

## 6. Employees Endpoint

- [ ] **Basic Request**
  ```
  GET /dynamics/entities/employees
  Authorization: Bearer <token>
  ```
  - [ ] Status: 200 OK
  - [ ] Response has `value` array
  - [ ] Employee records returned

- [ ] **Filter by Personnel Number**
  ```
  GET /dynamics/entities/employees?$filter=PersonnelNumber eq 'EMP-001'
  ```
  - [ ] Specific employee returned

- [ ] **Search by Name (if supported)**
  ```
  GET /dynamics/entities/employees?$filter=contains(FirstName, 'John')
  ```
  - [ ] Matching employees returned

- [ ] **Select Specific Fields**
  ```
  GET /dynamics/entities/employees?$select=PersonnelNumber,FirstName,LastName,Email
  ```
  - [ ] Only selected fields returned

## 7. Error Handling

- [ ] **No Authentication**
  ```
  GET /dynamics/entities/projects
  (No Authorization header)
  ```
  - [ ] Status: 401 Unauthorized

- [ ] **Invalid Token**
  ```
  GET /dynamics/entities/projects
  Authorization: Bearer invalid-token
  ```
  - [ ] Status: 401 Unauthorized

- [ ] **Invalid Filter Syntax**
  ```
  GET /dynamics/entities/projects?$filter=InvalidSyntax
  ```
  - [ ] Status: 400 Bad Request or 500 (depends on D365)
  - [ ] Error message provided

- [ ] **Invalid Parameter Value**
  ```
  GET /dynamics/entities/projects?$top=-1
  ```
  - [ ] Status: 400 Bad Request
  - [ ] Validation error message

## 8. Swagger Documentation

- [ ] **Access Swagger UI**
  - Open `http://localhost:3000/api`
  - [ ] "D365 Entities" tag visible
  - [ ] All 7 endpoints listed

- [ ] **Try an Endpoint in Swagger**
  - [ ] Click "Try it out" on any endpoint
  - [ ] Add Authorization token
  - [ ] Execute request
  - [ ] Response displayed correctly

## 9. Performance Tests

- [ ] **Large Result Set**
  ```
  GET /dynamics/entities/projects?$top=1000
  ```
  - [ ] Request completes in reasonable time
  - [ ] All records returned

- [ ] **Complex Filter**
  ```
  GET /dynamics/entities/budget/project-budget-lines?$filter=BudgetAmount gt 10000 and Status eq 'Approved'
  ```
  - [ ] Filter applied correctly
  - [ ] Request completes successfully

## 10. Integration Tests

- [ ] **Get Projects, then Budget for Project**
  1. Get project list: `GET /dynamics/entities/projects?$top=1`
  2. Extract ProjectId from first result
  3. Get budget: `GET /dynamics/entities/budget/project-budget-lines?$filter=ProjectId eq '<ProjectId>'`
  - [ ] Related budget data returned

- [ ] **Get Work Done with Employee Info**
  1. Get work done: `GET /dynamics/entities/work-done/headers?$top=1`
  2. Extract EmployeeId (if available)
  3. Get employee: `GET /dynamics/entities/employees?$filter=PersonnelNumber eq '<EmployeeId>'`
  - [ ] Employee data retrieved

## Results Summary

**Date Tested**: _______________  
**Tested By**: _______________  

**Total Tests**: 50+  
**Passed**: _____  
**Failed**: _____  

### Issues Found
1. 
2. 
3. 

### Notes
- 
- 
- 

## Next Steps After Testing

- [ ] Share results with team
- [ ] Connect with Arsh if entity relationships need clarification
- [ ] Document any entity-specific business rules discovered
- [ ] Set up monitoring for production use
- [ ] Configure appropriate caching if needed
