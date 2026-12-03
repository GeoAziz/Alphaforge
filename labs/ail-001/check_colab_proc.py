import os
import subprocess

print("Current files in /content:")
print(os.listdir("."))
print("\nChecking python processes:")
res = subprocess.run(["ps", "aux"], capture_output=True, text=True)
for line in res.stdout.splitlines():
    if "python" in line or "train" in line:
        print(" ", line)
