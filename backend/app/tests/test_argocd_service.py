
import unittest
from unittest.mock import patch, MagicMock
import os
import sys

# Add the project root to sys.path to import app
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))

from app.services.argocd_service import add_repo

class TestArgoCDService(unittest.TestCase):

    @patch('app.services.argocd_service.ARGOCD_TOKEN', None)
    def test_add_repo_missing_token(self):
        with self.assertRaises(ValueError) as cm:
            add_repo("https://github.com/test/repo")
        self.assertEqual(str(cm.exception), "ARGOCD_AUTH_TOKEN environment variable is not set")

    @patch('app.services.argocd_service.ARGOCD_TOKEN', 'fake-token')
    @patch('requests.post')
    def test_add_repo_unauthorized(self, mock_post):
        mock_response = MagicMock()
        mock_response.status_code = 401
        mock_response.text = '{"error":"unauthorized"}'
        mock_post.return_value = mock_response
        
        with self.assertRaises(Exception) as cm:
            add_repo("https://github.com/test/repo")
        self.assertIn("401", str(cm.exception))
        self.assertIn("unauthorized", str(cm.exception))

if __name__ == '__main__':
    unittest.main()
