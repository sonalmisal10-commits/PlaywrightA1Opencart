@echo off
echo ==========================================
echo       Node.js Environment Setup
echo ==========================================

echo.
echo [1/9] Installing dotenv...
call npm install dotenv

echo.
echo [2/9] Installing Faker...
call npm install @faker-js/faker

echo.
echo [3/9] Installing Luxon...
call npm install luxon

echo.
echo [4/9] Installing AJV, CSV Parse and XLSX...
call npm install ajv csv-parse xlsx

echo.
echo [5/9] Installing Axe Playwright...
call npm install @axe-core/playwright

echo.
echo [6/9] Installing Allure Playwright...
call npm install allure-playwright

echo.
echo [7/9] Installing Node.js Types...
call npm install -D @types/node

echo.
echo [8/9] Installing Playwright browsers...
call npx playwright install

echo.
echo [9/9] Installing MySQL2...
call npm install mysql2

echo.
echo ==========================================
echo       Environment Setup Completed!
echo ==========================================

pause