import yaml
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
MATRIX_FILE = BASE_DIR / "capability-matrix.yml"

def load_matrix():
    with open(MATRIX_FILE, "r") as f:
        return yaml.safe_load(f)

