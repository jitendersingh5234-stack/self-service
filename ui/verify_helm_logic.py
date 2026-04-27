import sys
import os

# Add backend to path
sys.path.append(os.path.join(os.getcwd(), "backend"))

from app.services.helm_generator import generate_helm_chart

def test_helm_logic():
    print("Testing Helm Chart Generation Logic...")
    
    # Test Maven (Should include secretproviderclass.yaml)
    print("Testing Maven project...")
    chart_maven = generate_helm_chart("maven-project", "1.0.0", "maven")
    assert "templates/secretproviderclass.yaml" in chart_maven
    assert "secretProviderClass:" in chart_maven["values-sit.yaml"]
    print("✓ Maven project looks good")

    # Test Java (Should include secretproviderclass.yaml)
    print("Testing Java project...")
    chart_java = generate_helm_chart("java-project", "1.0.0", "java")
    assert "templates/secretproviderclass.yaml" in chart_java
    assert "secretProviderClass:" in chart_java["values-sit.yaml"]
    print("✓ Java project looks good")

    # Test Node (Should EXCLUDE secretproviderclass.yaml)
    print("\nTesting Node project...")
    chart_node = generate_helm_chart("node-project", "1.0.0", "node")
    assert "templates/secretproviderclass.yaml" not in chart_node
    assert "secretProviderClass:" not in chart_node["values-sit.yaml"]
    print("✓ Node project looks good (excluded correctly)")

    # Test Python (Should EXCLUDE secretproviderclass.yaml)
    print("Testing Python project...")
    chart_python = generate_helm_chart("python-project", "1.0.0", "python")
    assert "templates/secretproviderclass.yaml" not in chart_python
    assert "secretProviderClass:" not in chart_python["values-sit.yaml"]
    print("✓ Python project looks good (excluded correctly)")

if __name__ == "__main__":
    try:
        test_helm_logic()
        print("\nHelm logic verification successful!")
    except Exception as e:
        print(f"\nHelm logic verification failed: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
