from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from .models import Customer, CustomerAddress, CustomerContact


class CustomerSearchTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.ana = Customer.objects.create(
            name='Ana Ribeiro',
            company='Padaria Central',
            email='ana.ribeiro@exemplo.pt',
            phone='+351 921 199 660',
            nif='500039595',
        )
        cls.joao = Customer.objects.create(
            name='João Gonçalves',
            company='',
            email='joao@oficina.pt',
            phone='+351 912 000 111',
            nif='501234567',
        )
        cls.rita = Customer.objects.create(
            name='Rita Rodrigues',
            company='Farmácia Nova',
            email='rita@farmacia.pt',
            phone='+351 934 555 222',
        )
        CustomerAddress.objects.create(
            customer=cls.rita, street='Rua Augusta 1', postal_code='3000-150', municipality='Coimbra'
        )

    def search(self, query):
        return list(Customer.objects.search(query))

    def test_blank_query_returns_everything(self):
        self.assertEqual(len(self.search('   ')), 3)

    def test_prefix_and_accent_insensitive(self):
        self.assertEqual(self.search('joao gon'), [self.joao])
        self.assertEqual(self.search('GONÇ'), [self.joao])

    def test_company_and_address(self):
        self.assertEqual(self.search('padaria'), [self.ana])
        self.assertEqual(self.search('coimbra'), [self.rita])

    def test_full_and_partial_email(self):
        self.assertEqual(self.search('ana.ribeiro@exemplo.pt'), [self.ana])
        self.assertEqual(self.search('ana.rib'), [self.ana])
        self.assertEqual(self.search('ana.ribeiro@exem'), [self.ana])

    def test_nif_as_typed_or_displayed(self):
        self.assertEqual(self.search('500039595'), [self.ana])
        self.assertEqual(self.search('500 039 595'), [self.ana])
        self.assertEqual(self.search('5012'), [self.joao])

    def test_phone_with_or_without_separators(self):
        self.assertEqual(self.search('921199660'), [self.ana])
        self.assertEqual(self.search('199 660'), [self.ana])
        self.assertEqual(self.search('+351 921 199 660'), [self.ana])

    def test_typo_falls_back_to_trigram_similarity(self):
        results = self.search('ribiero')
        self.assertEqual(results, [self.ana])
        self.assertTrue(results[0].fuzzy)
        self.assertEqual(self.search('goncalvez'), [self.joao])

    def test_exact_matches_are_not_fuzzy(self):
        self.assertFalse(self.search('ribeiro')[0].fuzzy)

    def test_nothing_similar_returns_nothing(self):
        self.assertEqual(self.search('xqzwv'), [])

    def test_tsquery_syntax_is_neutralised(self):
        # Must not raise a tsquery syntax error.
        self.search("a' & b:* | !(")

    def test_customers_without_address_rank_normally(self):
        # Customers without an address used to get a NULL rank, which sorts
        # first under DESC.
        results = self.search('ribeiro')
        self.assertEqual(results[0], self.ana)
        self.assertGreater(results[0].rank, 0)


class CustomerSuggestEndpointTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        for i in range(12):
            Customer.objects.create(
                name=f'Ana Silva {i}', company='', email=f'ana{i}@x.pt', phone='+351 900 000 000'
            )
        cls.user = get_user_model().objects.create_user('staff', password='x')

    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_short_queries_return_nothing(self):
        response = self.client.get('/api/customers/suggest/', {'q': 'a'})
        self.assertEqual(response.json(), {'results': [], 'fuzzy': False})

    def test_returns_limited_lean_results(self):
        response = self.client.get('/api/customers/suggest/', {'q': 'ana'})
        body = response.json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(body['results']), 8)
        self.assertFalse(body['fuzzy'])
        self.assertEqual(
            set(body['results'][0]), {'id', 'name', 'company', 'nif', 'email', 'phone', 'status'}
        )

    def test_limit_is_clamped(self):
        response = self.client.get('/api/customers/suggest/', {'q': 'ana', 'limit': '999'})
        self.assertEqual(len(response.json()['results']), 12)
        response = self.client.get('/api/customers/suggest/', {'q': 'ana', 'limit': 'x'})
        self.assertEqual(len(response.json()['results']), 8)

    def test_flags_fuzzy_results(self):
        response = self.client.get('/api/customers/suggest/', {'q': 'silvz'})
        self.assertTrue(response.json()['fuzzy'])


class CustomerStatusFilterTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        Customer.objects.create(name='Ana', email='a@x.pt', phone='1', company='A')
        Customer.objects.create(name='Rui', email='r@x.pt', phone='2', company='R')
        Customer.objects.create(
            name='Eva', email='e@x.pt', phone='3', company='E', status=Customer.Status.INACTIVE
        )
        cls.user = get_user_model().objects.create_user('staff', password='x')

    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def names(self, params):
        response = self.client.get('/api/customers/', {'ordering': 'name', **params})
        self.assertEqual(response.status_code, 200)
        return [c['name'] for c in response.json()['results']]

    def test_filters_by_status(self):
        self.assertEqual(self.names({'status': 'active'}), ['Ana', 'Rui'])
        self.assertEqual(self.names({'status': 'inactive'}), ['Eva'])

    def test_unknown_or_blank_status_is_ignored(self):
        self.assertEqual(self.names({'status': 'bogus'}), ['Ana', 'Eva', 'Rui'])
        self.assertEqual(self.names({'status': ''}), ['Ana', 'Eva', 'Rui'])

    def test_combines_with_search(self):
        self.assertEqual(self.names({'status': 'inactive', 'search': 'ana'}), [])


class CustomerContactSearchTests(TestCase):
    def test_finds_customer_by_a_contacts_phone(self):
        acme = Customer.objects.create(name='Acme', company='', email='a@acme.pt', phone='+351 210 000 000')
        Customer.objects.create(name='Outra', company='', email='o@o.pt', phone='+351 220 000 000')
        CustomerContact.objects.create(customer=acme, name='Rui', phone='917 677 398')
        self.assertEqual(list(Customer.objects.search('917677398')), [acme])
        self.assertEqual(list(Customer.objects.search('917 677')), [acme])


class CustomerContactEndpointTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = get_user_model().objects.create_user('staff', password='x')
        cls.customer = Customer.objects.create(name='Acme', company='', email='a@acme.pt', phone='1')
        cls.other = Customer.objects.create(name='Outra', company='', email='o@o.pt', phone='2')
        cls.rui = CustomerContact.objects.create(customer=cls.customer, name='Rui', phone='917677398')
        CustomerContact.objects.create(customer=cls.other, name='Noutro', phone='9')

    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.url = f'/api/customers/{self.customer.pk}/contacts/'

    def test_lists_only_this_customers_contacts(self):
        body = self.client.get(self.url).json()
        self.assertEqual([c['name'] for c in body], ['Rui'])
        self.assertEqual(
            set(body[0]), {'id', 'customer', 'name', 'role', 'phone', 'email', 'created_at'}
        )

    def test_unknown_customer_is_404(self):
        self.assertEqual(self.client.get('/api/customers/999999/contacts/').status_code, 404)

    def test_creates_with_phone_or_email(self):
        r = self.client.post(self.url, {'name': '  Ana   Lopes ', 'role': 'Contabilista', 'email': 'ana@x.pt'})
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(r.json()['name'], 'Ana Lopes')
        self.assertEqual(r.json()['customer'], self.customer.pk)

    def test_requires_a_name_and_a_phone_or_email(self):
        self.assertEqual(self.client.post(self.url, {'name': 'Sem contacto'}).status_code, 400)
        self.assertEqual(self.client.post(self.url, {'name': ' ', 'phone': '9'}).status_code, 400)

    def test_updates_and_deletes(self):
        detail = f'{self.url}{self.rui.pk}/'
        r = self.client.patch(detail, {'role': 'Gerente'})
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.json()['role'], 'Gerente')
        self.assertEqual(self.client.patch(detail, {'phone': ''}).status_code, 400)
        self.assertEqual(self.client.delete(detail).status_code, 204)
        self.assertFalse(CustomerContact.objects.filter(pk=self.rui.pk).exists())

    def test_legacy_contact_without_phone_or_email_can_change_role(self):
        legacy = CustomerContact.objects.create(customer=self.customer, name='Legado')
        r = self.client.patch(f'{self.url}{legacy.pk}/', {'role': 'Sócio'})
        self.assertEqual(r.status_code, 200, r.content)

    def test_cannot_reach_another_customers_contact(self):
        theirs = CustomerContact.objects.get(customer=self.other)
        self.assertEqual(self.client.get(f'{self.url}{theirs.pk}/').status_code, 404)
