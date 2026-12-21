# Exact code shown in "Comment marche ChatGPT #1 : les tokens".
import tiktoken
enc = tiktoken.get_encoding("o200k_base")
ids = enc.encode("Le chat boit du lait.")
print(ids)
print([enc.decode([i]) for i in ids])
