"""Percorso ospite: gli endpoint RPO accettano chi non ha una sessione.

Il resto dell'app resta protetto: optional_active_user non indebolisce
require_active_user, e i test qui sotto lo verificano esplicitamente.
Nessun test legge il testo dei sorgenti: il cablaggio degli endpoint si
verifica con curl (§8.11), non con una grep dentro unittest.
"""
import unittest
from unittest import mock
from server.security import AuthError, optional_active_user


class OptionalActiveUserTests(unittest.TestCase):
    def test_ospite_senza_token_passa_senza_toccare_la_rete(self):
        with mock.patch("server.security._get_json") as upstream:
            self.assertIsNone(optional_active_user({}))
        upstream.assert_not_called()

    def test_header_vuoto_o_malformato_vale_come_ospite(self):
        for headers in ({}, {"authorization": ""}, {"authorization": "abc"}, {"authorization": "Basic abc"}):
            with self.subTest(headers=headers):
                with mock.patch("server.security._get_json") as upstream:
                    self.assertIsNone(optional_active_user(headers))
                upstream.assert_not_called()

    def test_token_presente_delega_alla_verifica_stretta(self):
        with mock.patch("server.security.require_active_user", return_value={"id": "user-1"}) as verified:
            self.assertEqual(optional_active_user({"authorization": "Bearer token"}), {"id": "user-1"})
        verified.assert_called_once_with({"authorization": "Bearer token"})

    def test_token_scaduto_resta_un_401(self):
        with mock.patch("server.security.require_active_user",
                        side_effect=AuthError("Sessione non valida.", 401)):
            with self.assertRaises(AuthError) as raised:
                optional_active_user({"authorization": "Bearer token"})
        self.assertEqual(raised.exception.status_code, 401)


if __name__ == "__main__":
    unittest.main()
