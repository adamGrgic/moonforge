//! The number of everything that may go wrong, which is what the person is shown first. Whoever makes an error numbers it: 1000 on is
//! the page and this server, 2000 on is this server and the Mythwright it runs an agent with, and 3000 on is what that Mythwright
//! said, passed on with its own name for it. A number keeps its meaning and is never used for another: docs/errors.md says each.

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Code {
    // 1001 is the page's own: this server did not answer, so nothing here could say it.
    SignedOut = 1002,
    LinkUsed = 1003,
    NotThere = 1004,
    AskedWrongly = 1005,
    AskedFromElsewhere = 1006,
    NotKept = 1007,
    NotOpened = 1008,
    NotLetIn = 1009,
    OwnModel = 1010,
    NotReachedThere = 1011,
    PackNotHere = 1020,
    PackFailed = 1021,
    NotAccepted = 1022,
    PackBusy = 1023,
    NoMythwright = 2001,
    DidNotStart = 2002,
    TookTooLong = 2003,
    DoesNotAnswer = 2004,
    StartingAgain = 2005,
    NotUnderstood = 2006,
    NoProgram = 2007,
    OwnersToDo = 2008,
    ItRefused = 3001,
    TurnFailed = 3002,
    KeyRefused = 3003,
}

/// Every one there is, in their order.
pub const ALL: &[Code] = &[
    Code::SignedOut,
    Code::LinkUsed,
    Code::NotThere,
    Code::AskedWrongly,
    Code::AskedFromElsewhere,
    Code::NotKept,
    Code::NotOpened,
    Code::NotLetIn,
    Code::OwnModel,
    Code::NotReachedThere,
    Code::PackNotHere,
    Code::PackFailed,
    Code::NotAccepted,
    Code::PackBusy,
    Code::NoMythwright,
    Code::DidNotStart,
    Code::TookTooLong,
    Code::DoesNotAnswer,
    Code::StartingAgain,
    Code::NotUnderstood,
    Code::NoProgram,
    Code::OwnersToDo,
    Code::ItRefused,
    Code::TurnFailed,
    Code::KeyRefused,
];
