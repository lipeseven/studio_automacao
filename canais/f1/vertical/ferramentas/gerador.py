"""Música e efeitos gerados no PC pelo Stable Audio Open (gratuito; o modelo fica no cache do Hugging Face).
Precisa, na .venv da raiz: torch com CUDA, diffusers, transformers, accelerate, torchsde e huggingface_hub."""


class Gerador:
    def __init__(self):
        import torch
        from diffusers import StableAudioPipeline
        from huggingface_hub import snapshot_download
        self.torch = torch
        pasta = snapshot_download("stabilityai/stable-audio-open-1.0", local_files_only=True, allow_patterns=[ "model_index.json", "projection_model/*", "scheduler/*", "text_encoder/*", "tokenizer/*", "transformer/*", "vae/*"])
        self.pipe = StableAudioPipeline.from_pretrained(pasta, torch_dtype=torch.float16).to("cuda")

    def liberar(self):
        del self.pipe
        self.torch.cuda.empty_cache()
