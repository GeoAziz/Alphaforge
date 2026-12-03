import torch
print("CUDA Available:", torch.cuda.is_available())
if torch.cuda.is_available():
    print("Device Name:", torch.cuda.get_device_name(0))
    print("Allocated Memory (GB):", round(torch.cuda.memory_allocated() / (1024**3), 2))
    print("Reserved Memory (GB):", round(torch.cuda.memory_reserved() / (1024**3), 2))
