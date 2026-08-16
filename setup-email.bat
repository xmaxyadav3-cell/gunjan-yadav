@echo off
cd /d c:\Users\HP\Desktop\portfolio-yadav
npm.cmd run setup:email
echo.
echo Testing email setup...
npm.cmd run test:mail
pause
