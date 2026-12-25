use super::*;
use soroban_sdk::testutils::Address as _;

fn setup(env: &Env) -> (PointsClient<'_>, Address) {
    let admin = Address::generate(env);
    let id = env.register(Points, (admin,));
    (PointsClient::new(env, &id), Address::generate(env))
}

#[test]
fn adds_points_and_rejects_reused_photo() {
    let env = Env::default();
    env.mock_all_auths();
    let (client, user) = setup(&env);
    let photo = BytesN::from_array(&env, &[1; 32]);

    client.record(&user, &Activity::PlantTree, &photo);
    client.record(&user, &Activity::Recycle, &BytesN::from_array(&env, &[2; 32]));
    assert_eq!(client.stats(&user), Stats { points: 130, count: 2 });

    let again = client.try_record(&user, &Activity::PlantTree, &photo);
    assert_eq!(again, Err(Ok(Error::PhotoAlreadyUsed)));
    assert_eq!(client.stats(&user).points, 130);
}

#[test]
#[should_panic]
fn refuses_without_signatures() {
    let env = Env::default();
    let (client, user) = setup(&env);
    client.record(&user, &Activity::Recycle, &BytesN::from_array(&env, &[3; 32]));
}
