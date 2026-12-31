import axios from 'axios';

const API_BASE = 'http://localhost:3001/api';

async function testLogins() {
  console.log('\n=== TESTING LOGIN ENDPOINTS ===\n');

  // Test admin login
  console.log('--- Testing Admin Login ---');
  try {
    const adminResponse = await axios.post(`${API_BASE}/auth/admin/login`, {
      username: 'admin',
      password: 'admin123'
    });
    console.log('✅ Admin login SUCCESS');
    console.log('Token received:', adminResponse.data.token ? 'Yes' : 'No');
    console.log('Admin data:', JSON.stringify(adminResponse.data.admin, null, 2));
  } catch (error: any) {
    console.log('❌ Admin login FAILED');
    console.log('Error:', error.response?.data || error.message);
  }

  console.log('\n--- Testing Team Login (team1) ---');
  try {
    const team1Response = await axios.post(`${API_BASE}/auth/team/login`, {
      teamId: 'team1',
      password: 'teampass1'
    });
    console.log('✅ Team1 login SUCCESS');
    console.log('Token received:', team1Response.data.token ? 'Yes' : 'No');
    console.log('Team data:', JSON.stringify(team1Response.data.team, null, 2));
  } catch (error: any) {
    console.log('❌ Team1 login FAILED');
    console.log('Error:', error.response?.data || error.message);
  }

  console.log('\n--- Testing Test Account Login ---');
  try {
    const testResponse = await axios.post(`${API_BASE}/auth/team/login`, {
      teamId: 'test',
      password: 'test1'
    });
    console.log('✅ Test login SUCCESS');
    console.log('Token received:', testResponse.data.token ? 'Yes' : 'No');
    console.log('Team data:', JSON.stringify(testResponse.data.team, null, 2));
  } catch (error: any) {
    console.log('❌ Test login FAILED');
    console.log('Error:', error.response?.data || error.message);
  }

  console.log('\n=== ALL TESTS COMPLETE ===\n');
}

testLogins().catch(console.error);
