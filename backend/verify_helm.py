
from app.services.helm_generator import generate_helm_chart
import yaml

print("Testing Java project...")
chart_java = generate_helm_chart('java-project', '1.0.0', 'java')
print(f"RESULT: SecretProviderClass in Java chart -> { 'templates/secretproviderclass.yaml' in chart_java }")

print("\nTesting Node project...")
chart_node = generate_helm_chart('node-project', '1.0.0', 'node')
print(f"RESULT: SecretProviderClass in Node chart -> { 'templates/secretproviderclass.yaml' in chart_node }")

