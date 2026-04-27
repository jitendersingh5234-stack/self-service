import sys
import os

# Add the app directory to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.services.pipeline_generator import generate_gitlab_ci

def test_generation():
    scenarios = [
        ("java", "ecs", "java-17"),
        ("node", "s3", "node-20"),
    ]
    
    for p_type, target, ver in scenarios:
        print(f"--- Testing Scenario: {p_type}, {target}, {ver} ---")
        output = generate_gitlab_ci(p_type, target, ver)
        print(output)
        print("\n" + "="*50 + "\n")

if __name__ == "__main__":
    test_generation()
